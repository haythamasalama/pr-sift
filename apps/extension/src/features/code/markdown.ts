import { codeFromPath } from '@pr-sift/core'
import { encodePath } from '../review/pull'
import { sanitizeHtml } from '../review/sanitize'
import type { Place } from './place'
import { repoKey, type CodeTree, type RepoRef } from './source'

export const isMarkdown = (path: string) => /\.(md|markdown|mdown|mkdn?)$/i.test(path)

const decode = (text: string) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

type Where = { repo: RepoRef; tree: Pick<CodeTree, 'ref' | 'at' | 'files'>; path: string }

/** An address written in the file, made whole. A leading slash means the top of the repository, as it does on GitHub. */
function whole(address: string, { repo, path }: Where, ref: string, view: 'blob' | 'raw'): string | null {
  const top = `https://github.com/${repo.owner}/${repo.repo}/${view}/${encodePath(ref)}/`
  const fromTop = /^\/(?!\/)/.test(address) && !address.toLowerCase().startsWith(`/${repoKey(repo)}/`)
  try {
    return fromTop ? new URL(address.slice(1), top).href : new URL(address, top + encodePath(path)).href
  } catch {
    return null
  }
}

/** GitHub's own HTML of a Markdown file, ready to show: links and pictures point where they do on GitHub. */
export function markdownHtml(html: string, where: Where, dark: boolean): string {
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${html}</body>`, 'text/html')
  const { repo, tree } = where
  for (const anchor of doc.querySelectorAll('.markdown-heading > a.anchor')) {
    anchor.parentElement!.dataset.heading = decode(anchor.getAttribute('href')?.slice(1) ?? '')
  }
  for (const picture of doc.querySelectorAll('picture')) {
    const source = [...picture.querySelectorAll('source')].find((s) => s.media.includes(dark ? 'dark' : 'light'))
    const src = source?.srcset.trim().split(/[\s,]/)[0]
    if (src) picture.querySelector('img')?.setAttribute('src', src)
  }
  for (const link of doc.querySelectorAll('a[href]')) {
    const url = whole(link.getAttribute('href')!, where, tree.ref, 'blob')
    if (url) link.setAttribute('href', url)
  }
  for (const media of doc.querySelectorAll('[src]')) {
    const url = whole(media.getAttribute('src')!, where, tree.at, 'raw')
    // An address copied from the file's page shows that page, not the picture.
    const page = `https://github.com/${repo.owner}/${repo.repo}/blob/`
    if (url) media.setAttribute('src', url.startsWith(page) ? url.replace('/blob/', '/raw/') : url)
  }
  return sanitizeHtml((doc.querySelector('article') ?? doc.body).innerHTML)
}

/** What a link in the file leads to when this view can show it: a file, a folder, or a heading in a file. */
export function placeOf(href: string, { repo, tree }: Omit<Where, 'path'>): Place | null {
  const url = new URL(href)
  const page = url.origin === 'https://github.com' ? codeFromPath(url.pathname) : null
  if (!page || repoKey(page) !== repoKey(repo) || !`${page.rest}/`.startsWith(`${tree.ref}/`)) return null
  const path = page.rest.slice(tree.ref.length + 1)
  const heading = decode(url.hash.slice(1))
  if (tree.files.some((f) => f.filename === path)) {
    const line = Number(/^L(\d+)/.exec(heading)?.[1] ?? 0)
    return { kind: 'file', path, ...(line ? { line } : heading ? { heading } : {}) }
  }
  return !path || tree.files.some((f) => f.filename.startsWith(path + '/')) ? { kind: 'folder', path } : null
}
