import { summarizeChange, type ChangeKind } from './changeKinds'
import { parsePatch } from './diff'
import { matcher } from './glob'
import { matchesExtension, normalizeExtension } from './extensions'
import { matchesScope } from './scopes'
import type { DiffRow, PrFile } from './types'

export interface FileQuery {
  /** Path patterns, such as `src/**`. A file matches any of them. */
  paths?: string[]
  exclude?: string[]
  extensions?: string[]
  statuses?: string[]
  /** Smart filter names: ai, tests, docs, migrations, translations, config, ci. */
  categories?: string[]
  viewed?: boolean
  /** Only files whose whole change is of one of these kinds. */
  change?: ChangeKind[]
  minLines?: number
  maxLines?: number
  /** At least one changed line matches. */
  anyLine?: string
  /** Every changed line that is not blank matches. */
  everyLine?: string
  /** The whole change is this text replaced by that one. */
  replaced?: { from: string; to: string }
}

export type QueryFile = PrFile & { viewed?: boolean }

const changedRows = (file: PrFile) => parsePatch(file.patch ?? '').filter((r) => r.kind === 'add' || r.kind === 'del')
const complete = (file: PrFile, rows: DiffRow[]) => rows.length > 0 && rows.length === file.additions + file.deletions

export function lineRegex(source: string): RegExp {
  if (source.length > 500) throw new Error('The pattern is too long (500 characters at most).')
  try {
    return new RegExp(source)
  } catch (e) {
    throw new Error(`Not a valid regular expression: ${e instanceof Error ? e.message : source}`, { cause: e })
  }
}

function onlyReplaced(rows: DiffRow[], { from, to }: { from: string; to: string }): boolean {
  if (!from) return false
  const removed = rows.filter((r) => r.kind === 'del').map((r) => r.text.replaceAll(from, to))
  const added = rows.filter((r) => r.kind === 'add').map((r) => r.text)
  return removed.length > 0 && removed.length === added.length && removed.every((line, i) => line === added[i])
}

export function queryFiles<T extends QueryFile>(files: readonly T[], query: FileQuery): T[] {
  const inPaths = query.paths?.length ? matcher(query.paths) : () => true
  const excluded = query.exclude?.length ? matcher(query.exclude) : () => false
  const extensions = (query.extensions ?? []).map(normalizeExtension).filter(Boolean)
  const any = query.anyLine ? lineRegex(query.anyLine) : null
  const every = query.everyLine ? lineRegex(query.everyLine) : null
  return files.filter((f) => {
    if (!inPaths(f.filename) || excluded(f.filename)) return false
    if (extensions.length && !extensions.some((ext) => matchesExtension(f.filename, ext))) return false
    if (query.statuses?.length && !query.statuses.includes(f.status)) return false
    if (query.categories?.length && !query.categories.some((id) => matchesScope(f.filename, `cat:${id}`))) return false
    if (query.viewed !== undefined && Boolean(f.viewed) !== query.viewed) return false
    const lines = f.additions + f.deletions
    if (query.minLines !== undefined && lines < query.minLines) return false
    if (query.maxLines !== undefined && lines > query.maxLines) return false
    if (query.change?.length) {
      const { kinds } = summarizeChange(f)
      if (!query.change.some((kind) => kinds.includes(kind))) return false
    }
    if (!any && !every && !query.replaced) return true
    const rows = changedRows(f)
    if (any && !rows.some((r) => any.test(r.text))) return false
    // A rule about the whole change needs the whole change: a cut or missing patch never matches.
    if (every && !(complete(f, rows) && rows.some((r) => r.text.trim()) && rows.every((r) => !r.text.trim() || every.test(r.text))))
      return false
    if (query.replaced && !(complete(f, rows) && onlyReplaced(rows, query.replaced))) return false
    return true
  })
}
