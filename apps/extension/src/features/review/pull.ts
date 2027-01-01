import { GhError, ReloadedError, backgroundText, gh, hasToken } from './github'
import { avatarUrl, descriptionFrom, hashText, infoFromPagePayload, lacksPatch, parseDiff, prState } from '@pr-sift/core'
import { takeEarlyDiff } from '../../lib/earlyDiff'
import { ConnectionError, readBytes, readText } from '../../lib/net'
import { prKey, type PrFile, type PrInfo, type PrRef, type Via } from '../../lib/types'

export interface Loaded {
  info: PrInfo
  files: PrFile[]
  via: Via
  signature: string
  headSha: string
}

export const basePath = (pr: PrRef) => `/${pr.owner}/${pr.repo}/pull/${pr.number}`

const RETRY_AFTER = 1000

/** Asks once more after a dropped connection or a server error. A connection that went quiet is not asked twice in a row. */
async function steady<T>(task: () => Promise<T>): Promise<T> {
  try {
    return await task()
  } catch (e) {
    const passing =
      e instanceof ConnectionError ? e.failure === 'network' || e.failure === 'interrupted' : e instanceof GhError && e.status >= 500
    if (!passing) throw e
    await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER))
    return task()
  }
}

/** The pull request's own page, or nothing when it can't be read: the review only takes details from it. */
async function readPage(base: string, fresh = false): Promise<string> {
  const res = await readText(base, { credentials: 'same-origin', ...(fresh ? { cache: 'no-store' } : {}) }).catch(() => null)
  return res?.ok ? res.text : ''
}

export async function fetchDiff(base: string, fresh = false): Promise<string> {
  const problems: string[] = []
  let lost: ConnectionError | null = null
  let refused: { status: number; retryAt?: number } = { status: 0 }
  // GitHub answers a .diff with a redirect to patch-diff.githubusercontent.com, which a fetch from the page may not
  // follow, so the background worker reads it first and the page fetch is the fallback.
  try {
    const res = await steady(() => backgroundText('https://github.com' + base + '.diff', fresh))
    if (res.ok) return res.text
    refused = res
    problems.push(`background fetch: ${res.error ?? res.status} (${res.url})`)
  } catch (e) {
    if (e instanceof ReloadedError) throw e
    if (e instanceof ConnectionError) lost = e
    // Without a connection, or on one that went quiet, the page would only wait again for the same answer.
    if (lost?.failure === 'offline' || lost?.failure === 'timeout') throw lost
    problems.push(`background fetch: ${(e as Error).message}`)
  }
  try {
    const res = await readText(base + '.diff', { credentials: 'same-origin', cache: fresh ? 'no-store' : 'default' })
    if (res.ok) return res.text
    refused = res
    problems.push(`page fetch: ${res.status}`)
  } catch (e) {
    problems.push(`page fetch: ${(e as Error).message}`)
  }
  throw lost ?? new GhError(problems.join('; '), refused.status, refused.retryAt)
}

async function diffForLoad(base: string): Promise<string> {
  const early = await takeEarlyDiff(base)?.catch(() => null)
  return early ?? fetchDiff(base, true)
}

function pageInfo(doc: Document): Partial<PrInfo> {
  let info: Partial<PrInfo> = {}
  for (const script of doc.querySelectorAll('script[data-target="react-app.embeddedData"]')) {
    try {
      info = infoFromPagePayload(JSON.parse(script.textContent ?? ''))
    } catch {
      continue
    }
    if (Object.keys(info).length) break
  }
  if (info.descriptionHtml !== undefined) return info
  // GitHub serves two pull request pages. The newer one has the description in its data, the older one only in its markup.
  const body = doc.querySelector('rails-partial[data-partial-name$=".Body"] .js-comment-body') ?? doc.querySelector('.js-comment-body')
  const descriptionHtml = descriptionFrom(body?.innerHTML)
  return descriptionHtml === undefined ? info : { ...info, descriptionHtml }
}

async function loadViaSession(pr: PrRef): Promise<Omit<Loaded, 'via'>> {
  const base = basePath(pr)
  const [diffText, html] = await Promise.all([diffForLoad(base), readPage(base)])
  const files = parseDiff(diffText, base)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const page = pageInfo(doc)
  const title = doc.querySelector('.js-issue-title')?.textContent?.trim() || page.title || document.title.split(' by ')[0] || ''
  const headSha = /"headSha":"([0-9a-f]{40})"/.exec(html)?.[1] ?? ''
  return { info: { ...page, title }, files, signature: hashText(diffText), headSha }
}

interface ApiPull {
  title: string
  changed_files: number
  head: { sha: string; ref?: string }
  base?: { ref?: string }
  user?: { login?: string; avatar_url?: string } | null
  commits?: number
  state?: string
  merged?: boolean
  draft?: boolean
  body_html?: string | null
}

interface ApiFile {
  filename: string
  status: string
  additions: number
  deletions: number
  patch?: string
  sha: string
  blob_url: string
  previous_filename?: string
}

// Few at a time: on a slow connection thirty pages at once starve each other until all of them time out.
const PARALLEL_PAGES = 4
// Pages that arrived before a load failed, so trying again asks only for the missing ones.
const arrivedPages = new Map<string, ApiFile[]>()

/** Every page of the file list, or an error. A page left out would show the review as complete with files missing. */
async function fetchFilePages(api: string, sha: string, count: number): Promise<ApiFile[]> {
  const pages: ApiFile[][] = []
  let next = 1
  const lane = async () => {
    while (next <= count) {
      const page = next++
      const key = `${api}@${sha}:${page}`
      try {
        const files = arrivedPages.get(key) ?? (await steady(() => gh<ApiFile[]>(`${api}/files?per_page=100&page=${page}`)))
        arrivedPages.set(key, files)
        pages[page - 1] = files
      } catch (e) {
        next = count + 1
        throw e
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(PARALLEL_PAGES, count) }, lane))
  arrivedPages.clear()
  return pages.flat()
}

async function loadViaApi(pr: PrRef): Promise<Omit<Loaded, 'via'>> {
  const api = `/repos/${pr.owner}/${pr.repo}/pulls/${pr.number}`
  const data = await steady(() => gh<ApiPull>(api, undefined, undefined, 'application/vnd.github.html+json'))
  const pages = Math.min(30, Math.max(1, Math.ceil(data.changed_files / 100)))
  const files = (await fetchFilePages(api, data.head.sha, pages)).map<PrFile>((f) => ({
    filename: f.filename,
    status: f.status,
    additions: f.additions,
    deletions: f.deletions,
    patch: f.patch,
    // The same fingerprint the session load gives a file, so viewed marks survive a load that falls back to the API.
    hash: f.patch ? hashText(f.patch.replace(/\n$/, '')) : f.sha,
    blob_url: f.blob_url,
    ...(f.previous_filename ? { previous: f.previous_filename } : {}),
    ...(lacksPatch(f, f.sha) ? { unread: true as const } : {}),
  }))
  const info: PrInfo = {
    title: data.title,
    author: data.user?.login,
    authorAvatar: avatarUrl(data.user?.avatar_url),
    base: data.base?.ref,
    head: data.head.ref,
    commits: data.commits,
    changedFiles: data.changed_files,
    state: prState(data.state, { merged: data.merged, draft: data.draft }),
    descriptionHtml: descriptionFrom(data.body_html),
  }
  return { info, files, signature: data.head.sha, headSha: data.head.sha }
}

/** The page's own session can't read the diff, and there is no token to ask the API with. */
export class NeedsTokenError extends Error {}

// A token would not help with a missing pull request, a limit or a GitHub that is down.
const hasOwnFix = (status: number) => status === 404 || status === 429 || status >= 500

export async function loadPr(pr: PrRef): Promise<Loaded> {
  let sessionError: unknown
  try {
    return { ...(await loadViaSession(pr)), via: 'session' }
  } catch (e) {
    if (e instanceof ReloadedError) throw e
    sessionError = e
  }
  const lost = sessionError instanceof ConnectionError ? sessionError : null
  if (lost?.failure === 'offline') throw lost
  if (!(await hasToken())) {
    if (lost) throw lost
    if (sessionError instanceof GhError && hasOwnFix(sessionError.status)) throw sessionError
    throw new NeedsTokenError(
      `Could not read this pull request with your GitHub session (${(sessionError as Error).message}). Add a token in the extension options to use the API instead.`,
    )
  }
  try {
    return { ...(await loadViaApi(pr)), via: 'api' }
  } catch (e) {
    throw e instanceof ConnectionError ? e : (lost ?? e)
  }
}

const PREFETCH_AGE = 30_000
const prefetched = new Map<string, { at: number; result: Promise<Loaded> }>()

/** Starts loading a pull request before the review opens, for example while the pointer is on the PR Sift button. */
export function prefetchPr(pr: PrRef) {
  const key = prKey(pr)
  const entry = prefetched.get(key)
  if (entry && Date.now() - entry.at < PREFETCH_AGE) return
  const result = loadPr(pr)
  result.catch(() => prefetched.delete(key))
  prefetched.set(key, { at: Date.now(), result })
}

/** A prefetched load for this pull request, once, if it is recent. */
export function takePrefetched(pr: PrRef): Promise<Loaded> | null {
  const key = prKey(pr)
  const entry = prefetched.get(key)
  prefetched.delete(key)
  return entry && Date.now() - entry.at < PREFETCH_AGE ? entry.result : null
}

export interface Probe {
  signature: string
  state: PrInfo['state']
  /** The head commit the page names, when it names one. */
  headSha?: string
  /** What the page says about the pull request, for a load that could not read the page. */
  info?: Partial<PrInfo>
}

export async function fetchProbe(pr: PrRef, via: Via): Promise<Probe> {
  if (via === 'api') {
    const data = await gh<ApiPull>(`/repos/${pr.owner}/${pr.repo}/pulls/${pr.number}`)
    return { signature: data.head.sha, headSha: data.head.sha, state: prState(data.state, { merged: data.merged, draft: data.draft }) }
  }
  const base = basePath(pr)
  const [diffText, html] = await Promise.all([fetchDiff(base, true), readPage(base, true)])
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const headSha = /"headSha":"([0-9a-f]{40})"/.exec(html)?.[1]
  const info = pageInfo(doc)
  return { signature: hashText(diffText), headSha, state: info.state, info }
}

const decodeBase64 = (content: string) => Uint8Array.from(atob(content.replace(/\n/g, '')), (ch) => ch.charCodeAt(0))

export const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')

export async function fetchFileLines(pr: PrRef, sha: string, path: string): Promise<string[]> {
  const encoded = encodePath(path)
  let text: string | null = null
  const res = await readText(`/${pr.owner}/${pr.repo}/raw/${sha}/${encoded}`, { credentials: 'same-origin' }).catch(() => null)
  if (res?.ok) text = res.text
  if (text === null && (await hasToken())) {
    const data = await gh<{ content?: string; encoding?: string }>(`/repos/${pr.owner}/${pr.repo}/contents/${encoded}?ref=${sha}`)
    if (data.encoding === 'base64' && data.content) text = new TextDecoder().decode(decodeBase64(data.content))
  }
  if (text === null) throw new Error('Could not load ' + path)
  return (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n')
}

/** The file itself at a commit or a branch. */
export async function fetchFileBytes(pr: Pick<PrRef, 'owner' | 'repo'>, ref: string, path: string): Promise<Uint8Array<ArrayBuffer>[]> {
  const encoded = encodePath(path)
  const repo = `/repos/${pr.owner}/${pr.repo}`
  const res = await readBytes(`/${pr.owner}/${pr.repo}/raw/${encodePath(ref)}/${encoded}`, { credentials: 'same-origin' }).catch(() => null)
  if (res?.ok) return res.bytes
  if (!(await hasToken())) throw new Error('Could not load ' + path)
  const data = await gh<{ content?: string; encoding?: string; sha: string }>(`${repo}/contents/${encoded}?ref=${encodeURIComponent(ref)}`)
  if (data.encoding === 'base64' && data.content) return [decodeBase64(data.content)]
  // Past 1 MB the contents come without the content.
  const blob = await gh<{ content: string }>(`${repo}/git/blobs/${data.sha}`)
  return [decodeBase64(blob.content)]
}

/** The commit the pull request's changes start from. A merged one still answers with the base it was merged into. */
export async function fetchMergeBase(pr: PrRef): Promise<string> {
  const repo = `/repos/${pr.owner}/${pr.repo}`
  const { base, head } = await gh<{ base: { sha: string }; head: { sha: string } }>(`${repo}/pulls/${pr.number}`)
  const compared = await gh<{ merge_base_commit: { sha: string } }>(`${repo}/compare/${base.sha}...${head.sha}?per_page=1`)
  return compared.merge_base_commit.sha
}
