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

/**
 * A text to compare without case, as long as the one it came from, so a place in one is the same place in the other. Plain lower
 * case makes `İ` two characters and gives the last sigma of a word its own letter. Every kind of space looks the same, so it is.
 */
export function fold(text: string): string {
  const lower = text.toLowerCase().replace(/[\t\u00a0]/g, ' ')
  if (!/\P{ASCII}/u.test(text)) return lower
  return [...text]
    .map((char) => char.toLowerCase().slice(0, char.length))
    .join('')
    .replace(/[\t\u00a0\u2007\u202f]/g, ' ')
    .replace(/ς/g, 'σ')
}

/** Files whose path holds every word of the query, the ones named that way first. */
export function findNames(files: readonly PrFile[], query: string): PrFile[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const ranked: { file: PrFile; rank: number }[] = []
  for (const file of files) {
    const path = fold(file.filename)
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
  const q = fold(query)
  return q ? lines.flatMap((text, i) => (fold(text).includes(q) ? [{ line: i + 1, text }] : [])) : []
}

export interface Excerpt {
  before: string
  match: string
  after: string
}

const LEAD = 22
const KEEP = 14

/** One matching line for a narrow list: no indent, and cut in front when the match sits far to the right. `col` says which match. */
export function excerpt(text: string, query: string, col?: number): Excerpt {
  const line = text.trimStart()
  const at = col === undefined ? fold(line).indexOf(fold(query)) : col - (text.length - line.length)
  if (at < 0) return { before: line, match: '', after: '' }
  const from = at > LEAD ? at - KEEP : 0
  return {
    before: (from ? '…' : '') + line.slice(from, at),
    match: line.slice(at, at + query.length),
    after: line.slice(at + query.length, at + query.length + 200),
  }
}

export interface Range {
  from: number
  to: number
}

/** Every place in the lines that holds the words, in order. */
export function findMatches(lines: readonly string[], query: string): { line: number; col: number; text: string }[] {
  const q = fold(query)
  if (!q) return []
  return lines.flatMap((text, i) => {
    const line = fold(text)
    const found = []
    for (let col = line.indexOf(q); col >= 0; col = line.indexOf(q, col + q.length)) found.push({ line: i + 1, col, text })
    return found
  })
}

/**
 * Puts a tag round parts of a highlighted line, given by their columns, in order and apart from each other. A part can start in
 * one colour and end in another, and then it gets a tag in each.
 */
export function wrapRanges<T extends Range>(html: string, ranges: readonly T[], open: (range: T) => string, close: string): string {
  if (!ranges.length) return html
  let out = ''
  let col = 0
  let next = 0
  let inside = false
  const end = () => {
    if (inside) out += close
    inside = false
  }
  for (const piece of html.match(/<[^>]*>|&[a-z#0-9]+;|[^<&]|[<&]/gi) ?? []) {
    if (piece.length > 1 && piece.startsWith('<')) {
      end()
      out += piece
      continue
    }
    while (next < ranges.length && col >= ranges[next]!.to) {
      end()
      next++
    }
    const range = ranges[next]
    if (range && col >= range.from && !inside) {
      out += open(range)
      inside = true
    }
    out += piece
    col++
  }
  end()
  return out
}
