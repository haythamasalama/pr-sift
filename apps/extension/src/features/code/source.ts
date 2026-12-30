import { codeFile, splitRef, type CodePage, type PrFile } from '@pr-sift/core'
import { ConnectionError, readText } from '../../lib/net'
import { GhError, ReloadedError, gh, hasToken } from '../review/github'
import { NeedsTokenError, encodePath, fetchFileBytes } from '../review/pull'

export type RepoRef = Pick<CodePage, 'owner' | 'repo'>

export interface CodeTree {
  /** The branch, tag or commit on screen. */
  ref: string
  /** Empty when only the page could be read and it did not say. */
  defaultBranch: string
  /** What file contents are read at: the branch's commit, so they always match the list. */
  at: string
  /** The file or folder the page was on. */
  path: string
  files: PrFile[]
  /** In bytes. Missing when the list came from the page. */
  sizes: ReadonlyMap<string, number>
}

export type FileContent = { kind: 'text'; text: string; lines: string[] } | { kind: 'binary' | 'large' }

export const repoKey = (repo: RepoRef | null) => (repo ? `${repo.owner}/${repo.repo}`.toLowerCase() : '')
const apiPath = ({ owner, repo }: RepoRef) => `/repos/${owner}/${repo}`
const pagePath = ({ owner, repo }: RepoRef) => `/${owner}/${repo}`

export const codeUrl = (repo: RepoRef, ref: string, path: string, line = 0) =>
  `https://github.com${pagePath(repo)}/blob/${encodePath(ref)}/${encodePath(path)}${line ? `#L${line}` : ''}`

/** Runs `task` on every item, a few at a time, and keeps the order. */
export async function inBatches<T, R>(items: readonly T[], size: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await task(items[i]!)
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker))
  return results
}

interface ApiTree {
  truncated: boolean
  tree: { path: string; type: 'blob' | 'tree' | 'commit'; sha: string; size?: number }[]
}
interface ApiRef {
  ref: string
  object: { sha: string }
}

const treePath = (repo: RepoRef, sha: string) => `${apiPath(repo)}/git/trees/${encodeURIComponent(sha)}`

/** Every file below a tree. GitHub cuts the list at 100,000 entries or 7 MB, and then each folder is asked for by itself. */
async function allFiles(repo: RepoRef, sha: string, prefix = ''): Promise<ApiTree['tree']> {
  const below = (tree: ApiTree['tree']) =>
    tree.filter((entry) => entry.type === 'blob').map((entry) => (prefix ? { ...entry, path: prefix + entry.path } : entry))
  const whole = await gh<ApiTree>(`${treePath(repo, sha)}?recursive=1`)
  if (!whole.truncated) return below(whole.tree)
  const { tree } = await gh<ApiTree>(treePath(repo, sha))
  const folders = tree.filter((entry) => entry.type === 'tree')
  const inside = await inBatches(folders, 6, (folder) => allFiles(repo, folder.sha, `${prefix}${folder.path}/`))
  return [...below(tree), ...inside.flat()]
}

async function findRef(repo: RepoRef, rest: string): Promise<{ ref: string; path: string; at: string }> {
  const plain = rest.replace(/^refs\/(heads|tags)\//, '')
  const first = plain.split('/')[0]!
  const named = async (kind: 'heads' | 'tags') => {
    const refs = await gh<ApiRef[]>(`${apiPath(repo)}/git/matching-refs/${kind}/${encodeURIComponent(first)}`)
    return new Map(refs.map((r) => [r.ref.slice(`refs/${kind}/`.length), r.object.sha]))
  }
  const branches = await named('heads')
  const branch = splitRef(plain, [...branches.keys()])
  const at = branches.get(branch.ref)
  if (at) return { ...branch, at }
  // Only a tag with a slash in its name needs a look: a plain tag or a commit is the first part of the address.
  const tag = splitRef(plain, plain.includes('/') ? [...(await named('tags')).keys()] : [])
  return { ...tag, at: tag.ref }
}

const listed = (entries: ApiTree['tree']) => ({
  files: entries.map((entry) => codeFile(entry.path, entry.sha)),
  sizes: new Map(entries.map((entry) => [entry.path, entry.size ?? 0])),
})

async function fromApi(repo: RepoRef, rest: string): Promise<CodeTree> {
  const info = gh<{ default_branch: string }>(apiPath(repo))
  if (!rest) {
    const [{ default_branch: ref }, commits, entries] = await Promise.all([
      info,
      gh<{ sha: string }[]>(`${apiPath(repo)}/commits?per_page=1`),
      allFiles(repo, 'HEAD'),
    ])
    return { ref, defaultBranch: ref, at: commits[0]!.sha, path: '', ...listed(entries) }
  }
  const [{ default_branch }, found] = await Promise.all([info, findRef(repo, rest)])
  return { ...found, defaultBranch: default_branch, ...listed(await allFiles(repo, found.at)) }
}

function findKey(value: unknown, key: string, depth = 4): unknown {
  if (!value || typeof value !== 'object' || depth < 0) return undefined
  if (key in value) return (value as Record<string, unknown>)[key]
  for (const inner of Array.isArray(value) ? [] : Object.values(value)) {
    const found = findKey(inner, key, depth - 1)
    if (found !== undefined) return found
  }
  return undefined
}

const PAGE_DATA: RequestInit = {
  credentials: 'same-origin',
  cache: 'no-store',
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
}

async function pageData<T>(path: string): Promise<T> {
  const res = await readText(path, PAGE_DATA)
  if (!res.ok) throw new GhError(`${res.status}: GitHub did not give this page's data`, res.status, res.retryAt)
  return JSON.parse(res.text) as T
}

/** The same list GitHub's own "Go to file" uses, read with the session of the person on the page. Needs no token. */
async function fromPage(repo: RepoRef, page: Pick<CodePage, 'kind' | 'rest'>): Promise<CodeTree> {
  const place = page.rest ? `/${page.kind === 'blob' ? 'blob' : 'tree'}/${encodePath(page.rest)}` : ''
  const { payload } = await pageData<{ payload: unknown }>(pagePath(repo) + place)
  const info = findKey(payload, 'refInfo') as { name?: string; currentOid?: string } | undefined
  if (!info?.name || !info.currentOid) throw new Error('GitHub did not name a branch on this page')
  const { paths } = await pageData<{ paths: string[] }>(`${pagePath(repo)}/tree-list/${info.currentOid}?include_directories=false`)
  return {
    ref: info.name,
    defaultBranch: (findKey(payload, 'defaultBranch') as string | undefined) ?? '',
    at: info.currentOid,
    path: page.rest ? page.rest.slice(info.name.length + 1) : '',
    files: paths.map((path) => codeFile(path)),
    sizes: new Map(),
  }
}

// The page may still open what the token can't: a private repository it was not given, or single sign-on.
const pageMayHelp = (e: unknown) => e instanceof GhError && [401, 403, 404].includes(e.status)

export async function loadTree(repo: RepoRef, page: Pick<CodePage, 'kind' | 'rest'>): Promise<CodeTree> {
  if (await hasToken()) {
    try {
      return await fromApi(repo, page.rest)
    } catch (e) {
      if (!pageMayHelp(e)) throw e
      return fromPage(repo, page).catch(() => {
        throw e
      })
    }
  }
  try {
    return await fromPage(repo, page)
  } catch (e) {
    if (e instanceof ConnectionError || e instanceof ReloadedError) throw e
    if (e instanceof GhError && (e.status === 429 || e.status >= 500)) throw e
    throw new NeedsTokenError('GitHub did not give this page the list of files. Add a token in the extension options to read it.')
  }
}

const pages = new Map<string, { at: number; result: Promise<CodeTree> }>()
const PREFETCH_AGE = 20_000

const pageKey = (page: CodePage) => `${repoKey(page)}/${page.kind}/${page.rest}`

/** Starts the load as soon as the pointer is on the button. */
export function prefetchTree(page: CodePage) {
  const known = pages.get(pageKey(page))
  if (known && Date.now() - known.at < PREFETCH_AGE) return
  const result = loadTree(page, page)
  result.catch(() => pages.delete(pageKey(page)))
  pages.clear()
  pages.set(pageKey(page), { at: Date.now(), result })
}

export function takeTree(page: CodePage): Promise<CodeTree> {
  const known = pages.get(pageKey(page))
  pages.delete(pageKey(page))
  return known && Date.now() - known.at < PREFETCH_AGE ? known.result : loadTree(page, page)
}

export const LARGE_FILE = 3 * 1024 * 1024
const KEEP_FILES = 300
const contents = new Map<string, Promise<FileContent>>()

function toContent(bytes: Uint8Array<ArrayBuffer>[]): FileContent {
  if (bytes.reduce((sum, chunk) => sum + chunk.length, 0) > LARGE_FILE) return { kind: 'large' }
  // Git's own test: a file with a zero byte near its start is not text.
  if (bytes[0]?.subarray(0, 8000).includes(0)) return { kind: 'binary' }
  const decoder = new TextDecoder()
  const text = (bytes.map((chunk) => decoder.decode(chunk, { stream: true })).join('') + decoder.decode()).replace(/\r\n/g, '\n')
  return { kind: 'text', text, lines: (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n') }
}

/** A file as text, remembered while the tab is open. A commit never changes, so what was read once stays right. */
export function readFile(repo: RepoRef, tree: Pick<CodeTree, 'at' | 'sizes'>, path: string): Promise<FileContent> {
  if ((tree.sizes.get(path) ?? 0) > LARGE_FILE) return Promise.resolve({ kind: 'large' })
  const key = `${repoKey(repo)}@${tree.at}:${path}`
  const known = contents.get(key)
  if (known) return known
  const result = fetchFileBytes(repo, tree.at, path).then(toContent)
  contents.set(key, result)
  result.catch(() => contents.delete(key))
  if (contents.size > KEEP_FILES) contents.delete(contents.keys().next().value!)
  return result
}

const HTML = 'application/vnd.github.html+json'
const rendered = new Map<string, Promise<string>>()

/** A Markdown file as GitHub shows it. It comes from GitHub, so its own flavour, badges and emoji all look right. */
export function readMarkdown(repo: RepoRef, tree: Pick<CodeTree, 'at'>, path: string): Promise<string> {
  const key = `${repoKey(repo)}@${tree.at}:${path}`
  const known = rendered.get(key)
  if (known) return known
  const fromFilePage = async () => {
    const { payload } = await pageData<{ payload: unknown }>(`${pagePath(repo)}/blob/${encodePath(tree.at)}/${encodePath(path)}`)
    const html = findKey(payload, 'richText')
    if (typeof html !== 'string') throw new Error('GitHub did not show this file')
    return html
  }
  const read = async () => {
    if (!(await hasToken())) return fromFilePage()
    const file = `${apiPath(repo)}/contents/${encodePath(path)}?ref=${encodeURIComponent(tree.at)}`
    return gh<string>(file, 'GET', undefined, HTML).catch((e: unknown) => {
      if (pageMayHelp(e)) return fromFilePage()
      throw e
    })
  }
  const result = read()
  rendered.set(key, result)
  result.catch(() => rendered.delete(key))
  if (rendered.size > KEEP_FILES) rendered.delete(rendered.keys().next().value!)
  return result
}

const BRANCHES = 100

/** Branch names. A repository with more than fit in one answer is searched on GitHub by how the name starts. */
export async function fetchBranches(repo: RepoRef, startsWith = ''): Promise<{ names: string[]; more: boolean }> {
  if (!(await hasToken())) {
    const { refs } = await pageData<{ refs: string[] }>(`${pagePath(repo)}/refs?type=branch`)
    return { names: refs, more: false }
  }
  if (startsWith) {
    const refs = await gh<ApiRef[]>(`${apiPath(repo)}/git/matching-refs/heads/${encodePath(startsWith)}`)
    return { names: refs.slice(0, BRANCHES).map((r) => r.ref.slice('refs/heads/'.length)), more: false }
  }
  const branches = await gh<{ name: string }[]>(`${apiPath(repo)}/branches?per_page=${BRANCHES}`)
  return { names: branches.map((b) => b.name), more: branches.length === BRANCHES }
}

/** Files on the default branch that hold these words, by GitHub's code search. It says which files, not which lines. */
export async function searchCode(repo: RepoRef, query: string): Promise<{ paths: string[]; total: number }> {
  if (!(await hasToken())) throw new NeedsTokenError('Searching inside files needs a GitHub token.')
  const words = `"${query.replace(/["\\]/g, ' ').trim()}" repo:${repo.owner}/${repo.repo}`
  const found = await gh<{ total_count: number; items: { path: string }[] }>(`/search/code?per_page=100&q=${encodeURIComponent(words)}`)
  return { paths: found.items.map((item) => item.path), total: found.total_count }
}
