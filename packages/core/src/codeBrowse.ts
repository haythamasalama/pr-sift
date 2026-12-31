import type { PrFile, TreeNode } from './types'

/** A repository page on GitHub that shows code. `rest` is what follows `/tree/` or `/blob/`: a branch, then a path. */
export interface CodePage {
  owner: string
  repo: string
  kind: 'root' | 'tree' | 'blob'
  rest: string
}

const CODE_PATH = /^\/([^/]+)\/([^/]+)(?:\/(tree|blob)\/(.+?))?\/?$/

// GitHub's own pages with two parts, such as /settings/profile, which are not an owner and a repository.
const NOT_OWNERS = new Set(
  (
    'about account advisories apps blog codespaces collections contact copilot customer-stories dashboard discussions ' +
    'enterprise events explore features github-copilot issues join login logout marketplace mcp models new notifications ' +
    'organizations orgs pricing pulls readme resources search security sessions settings site solutions sponsors stars team ' +
    'topics trending users watching why-github'
  ).split(' '),
)

const decode = (path: string) => {
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

/** The code a github.com path shows, or null on every other page. */
export function codeFromPath(pathname: string): CodePage | null {
  const m = CODE_PATH.exec(pathname)
  if (!m || NOT_OWNERS.has(m[1]!.toLowerCase())) return null
  return { owner: m[1]!, repo: m[2]!, kind: (m[3] as 'tree' | 'blob' | undefined) ?? 'root', rest: decode(m[4] ?? '') }
}

/**
 * Splits `feat/cart/src/app.ts` into a branch and a path. A branch name can hold slashes, so only the names that exist
 * can tell where it ends; without a match the first part is taken, which is right for a tag or a commit.
 */
export function splitRef(rest: string, names: readonly string[]): { ref: string; path: string } {
  const found = names.filter((name) => rest === name || rest.startsWith(name + '/')).sort((a, b) => b.length - a.length)[0]
  const ref = found ?? rest.split('/')[0]!
  return { ref, path: rest.slice(ref.length + 1) }
}

/** A repository file in the shape the filters and the tree work with. Nothing changed in it. */
export const codeFile = (filename: string, hash = ''): PrFile => ({
  filename,
  status: 'unchanged',
  additions: 0,
  deletions: 0,
  hash,
  blob_url: '',
})

/** Every folder above a path, from the top down. */
export function foldersAbove(path: string): string[] {
  const parts = path.split('/').slice(0, -1)
  return parts.map((_, i) => parts.slice(0, i + 1).join('/'))
}

export function folderPaths(node: TreeNode): string[] {
  return node.dirs.flatMap((dir) => [dir.path, ...folderPaths(dir)])
}

export interface TreeRow {
  kind: 'folder' | 'file'
  name: string
  path: string
  depth: number
  open: boolean
}

/** The rows a tree shows with these folders open, as one flat list, so a big repository can draw only the ones on screen. */
export function treeRows(node: TreeNode, open: ReadonlySet<string>, depth = 0, rows: TreeRow[] = []): TreeRow[] {
  for (const dir of node.dirs) {
    const isOpen = open.has(dir.path)
    rows.push({ kind: 'folder', name: dir.name, path: dir.path, depth, open: isOpen })
    if (isOpen) treeRows(dir, open, depth + 1, rows)
  }
  for (const file of node.files) {
    rows.push({ kind: 'file', name: file.filename.slice(file.filename.lastIndexOf('/') + 1), path: file.filename, depth, open: false })
  }
  return rows
}

const README = /^readme(\.[a-z]+)?$/i

/** What to show when a repository opens on its front page: its README, or else the first file. */
export const frontFile = (files: readonly PrFile[]): string | undefined =>
  (files.find((f) => README.test(f.filename)) ?? files.find((f) => !f.filename.includes('/')) ?? files[0])?.filename

/** Files whose path holds every word of the query, the ones named that way first. */
export function findNames(files: readonly PrFile[], query: string): PrFile[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const ranked: { file: PrFile; rank: number }[] = []
  for (const file of files) {
    const path = file.filename.toLowerCase()
    if (!words.every((word) => path.includes(word))) continue
    const at = path.slice(path.lastIndexOf('/') + 1).indexOf(words[0]!)
    ranked.push({ file, rank: at === 0 ? 0 : at > 0 ? 1 : 2 })
  }
  return ranked.sort((a, b) => a.rank - b.rank || a.file.filename.length - b.file.filename.length).map(({ file }) => file)
}

export interface LineMatch {
  line: number
  text: string
}

export function matchingLines(lines: readonly string[], query: string): LineMatch[] {
  const q = query.toLowerCase()
  return q ? lines.flatMap((text, i) => (text.toLowerCase().includes(q) ? [{ line: i + 1, text }] : [])) : []
}

export interface Excerpt {
  before: string
  match: string
  after: string
}

const LEAD = 22
const KEEP = 14

/** One matching line for a narrow list: no indent, and cut in front when the match sits far to the right. */
export function excerpt(text: string, query: string): Excerpt {
  const line = text.trimStart()
  const at = line.toLowerCase().indexOf(query.toLowerCase())
  if (at < 0) return { before: line, match: '', after: '' }
  const from = at > LEAD ? at - KEEP : 0
  return {
    before: (from ? '…' : '') + line.slice(from, at),
    match: line.slice(at, at + query.length),
    after: line.slice(at + query.length, at + query.length + 200),
  }
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#39;': "'" }

/** Wraps every match in a highlighted line in `<mark>`. A match can start in one colour and end in another. */
export function markMatches(html: string, query: string): string {
  const pieces = html.match(/<[^>]*>|&[a-z#0-9]+;|[^]/gi) ?? []
  const isTag = (piece: string) => piece.length > 1 && piece.startsWith('<')
  const chars = pieces.filter((piece) => !isTag(piece)).map((piece) => ENTITIES[piece] ?? piece)
  const text = chars.join('').toLowerCase()
  const q = query.toLowerCase()
  if (!q || !text.includes(q)) return html
  const marked = new Uint8Array(text.length)
  for (let at = text.indexOf(q); at >= 0; at = text.indexOf(q, at + q.length)) marked.fill(1, at, at + q.length)
  let out = ''
  let i = 0
  let open = false
  const set = (on: boolean) => {
    if (on !== open) out += on ? '<mark>' : '</mark>'
    open = on
  }
  for (const piece of pieces) {
    if (isTag(piece)) set(false)
    else set(marked[i++] === 1)
    out += piece
  }
  set(false)
  return out
}
