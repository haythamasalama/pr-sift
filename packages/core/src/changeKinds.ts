import { parsePatch } from './diff'
import { importsOnSide } from './imports'
import type { DiffRow, PrFile } from './types'

export const CHANGE_KINDS = ['import_paths', 'imports', 'imports_and_namespace', 'whitespace', 'comments', 'rename_only'] as const
export type ChangeKind = (typeof CHANGE_KINDS)[number]

export interface PathMove {
  from: string
  to: string
}

export interface ChangeSummary {
  kinds: ChangeKind[]
  /** Where each import moved, when only import paths changed. */
  moves: PathMove[]
}

const HASH_COMMENTS = /\.(?:py|rb|sh|bash|zsh|ya?ml|toml|php|pl|r)$/i
const SLASH_COMMENTS = /\.(?:[cm]?[jt]sx?|vue|svelte|php|java|kts?|scala|cs|rs|go|c|cc|cpp|h|hpp|swift|dart|s[ac]ss|less|css)$/i
// These comments change what tools or the language do, so they count as code.
const DIRECTIVE =
  /^#!|^#\[|@ts-|eslint|prettier-ignore|phpstan|psalm|noqa|type:\s*ignore|pylint|rubocop|istanbul|c8 ignore|v8 ignore|@vite-ignore|webpack|nolint|go:|\+build|pragma|frozen_string_literal|coding:/i
// Indentation is part of the program in these.
const INDENT_MATTERS = /\.(?:pyi?|ya?ml|haml|pug|slim|coffee|sass|mk)$|(?:^|\/)Makefile$/i
const NAMESPACE = /^(?:namespace|package)\s+[\w.\\]+\s*;?$/

function isComment(filename: string, text: string): boolean {
  const t = text.trim()
  if (DIRECTIVE.test(t)) return false
  if (HASH_COMMENTS.test(filename) && t.startsWith('#')) return true
  if (!SLASH_COMMENTS.test(filename)) return false
  return (/^\/\//.test(t) && !/\.css$/i.test(filename)) || /^\/\*(?:(?!\*\/).)*(?:\*\/)?$/.test(t) || /^\*(?:\/$|\s(?!.*[;{]$)|$)/.test(t)
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((value, i) => value === b[i])

function movesBetween(before: ReturnType<typeof importsOnSide>['touched'], after: typeof before): PathMove[] | null {
  if (!before.length || before.length !== after.length) return null
  const left = [...after]
  const moves: PathMove[] = []
  for (const old of before) {
    // The same statement on both sides was only reordered.
    let at = left.findIndex((s) => s.names === old.names && s.path === old.path)
    if (at < 0) at = left.findIndex((s) => s.names === old.names)
    if (at < 0) return null
    const [now] = left.splice(at, 1)
    if (now!.path !== old.path) moves.push({ from: old.path, to: now!.path })
  }
  return moves
}

/** What a file's change is made of. A file with any other changed line gets no kind, so a match can be trusted. */
export function summarizeChange(file: PrFile): ChangeSummary {
  const none: ChangeSummary = { kinds: [], moves: [] }
  if (!file.patch) return file.status === 'renamed' && !file.additions && !file.deletions ? { kinds: ['rename_only'], moves: [] } : none
  if (file.status === 'added' || file.status === 'removed') return none
  const rows = parsePatch(file.patch)
  const changed = rows.filter((r) => r.kind === 'add' || r.kind === 'del')
  // A patch that was cut short says nothing certain about the rest of the file.
  const count = (kind: DiffRow['kind']) => changed.filter((r) => r.kind === kind).length
  if (!changed.length || count('add') !== file.additions || count('del') !== file.deletions) return none

  const solid = changed.filter((r) => r.text.trim())
  const kinds: ChangeKind[] = []
  let moves: PathMove[] = []

  const text = (kind: DiffRow['kind']) => {
    const lines = changed.filter((r) => r.kind === kind).map((r) => (INDENT_MATTERS.test(file.filename) ? r.text.trimEnd() : r.text.trim()))
    return lines.filter(Boolean)
  }
  if (sameList(text('del'), text('add'))) kinds.push('whitespace')
  else if (solid.every((r) => isComment(file.filename, r.text))) kinds.push('comments')
  else {
    const before = importsOnSide(file.filename, rows, 'old')
    const after = importsOnSide(file.filename, rows, 'new')
    const isImport = (r: DiffRow) => before.rows.has(r) || after.rows.has(r)
    if (solid.every(isImport)) {
      kinds.push('imports', 'imports_and_namespace')
      const found = movesBetween(before.touched, after.touched)
      if (found?.length) {
        kinds.unshift('import_paths')
        moves = found
      }
    } else if (solid.every((r) => isImport(r) || NAMESPACE.test(r.text.trimEnd()))) kinds.push('imports_and_namespace')
  }
  return { kinds, moves }
}
