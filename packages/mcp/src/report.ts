import { attentionPoints, parsePatch, summarizeChange, type AttentionPoint, type ChangeKind, type Note, type PathMove } from '@pr-sift/core'
import type { Review, ReviewFile } from './review'

export const MAX_TEXT = 28_000

const KIND_LABELS: Record<ChangeKind, string> = {
  import_paths: 'only import paths moved',
  imports: 'only imports changed',
  imports_and_namespace: 'only imports or the namespace changed',
  whitespace: 'only whitespace changed',
  comments: 'only comments changed',
  rename_only: 'renamed, content unchanged',
}

const STATUS_LABELS: Record<string, string> = { removed: 'deleted' }

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const lines = (f: ReviewFile) => f.additions + f.deletions
const size = (f: ReviewFile) => `+${f.additions} -${f.deletions}`

function tally<T>(items: readonly T[], keyOf: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length)
}

const extensionOf = (f: ReviewFile) => /[^/](\.[^./]+)$/.exec(f.filename)?.[1] ?? '(no extension)'
const folderOf = (f: ReviewFile) => f.filename.split('/').slice(0, -1).slice(0, 2).join('/') || '(root)'

function table(title: string, files: readonly ReviewFile[], keyOf: (f: ReviewFile) => string, limit = 12): string[] {
  const groups = tally(files, keyOf)
  const rows = groups.slice(0, limit).map(([key, group]) => {
    const add = group.reduce((n, f) => n + f.additions, 0)
    const del = group.reduce((n, f) => n + f.deletions, 0)
    return `- ${key}: ${plural(group.length, 'file')}, +${add} -${del}, ${group.filter((f) => f.viewed).length} viewed`
  })
  if (groups.length > limit) rows.push(`- and ${groups.length - limit} more`)
  return ['', `## ${title}`, ...rows]
}

export function fileLine(f: ReviewFile): string {
  const seen = f.viewed ? ', viewed' : f.changedSinceViewed ? ', changed since viewed' : ''
  return `- ${f.filename}: ${STATUS_LABELS[f.status] ?? f.status}, ${size(f)}${seen}`
}

export function overview({ snapshot, files }: Review): string {
  const { pr, info } = snapshot
  const viewed = files.filter((f) => f.viewed).length
  const add = files.reduce((n, f) => n + f.additions, 0)
  const del = files.reduce((n, f) => n + f.deletions, 0)
  const kinds = new Map<ChangeKind, number>()
  // Kinds contain each other, such as import_paths inside imports, so the total counts each file once.
  let mechanical = 0
  for (const f of files) {
    const found = summarizeChange(f).kinds
    if (found.length) mechanical++
    for (const kind of found) kinds.set(kind, (kinds.get(kind) ?? 0) + 1)
  }
  const facts = [
    info?.author && `by ${info.author}`,
    info?.state,
    info?.head && info.base && `${info.head} into ${info.base}`,
    info?.commits && plural(info.commits, 'commit'),
  ].filter(Boolean)
  return [
    `# ${pr.owner}/${pr.repo}#${pr.number} ${info?.title ?? ''}`.trimEnd(),
    ...(facts.length ? [facts.join(', ')] : []),
    '',
    `${plural(files.length, 'file')}, +${add} -${del}. ${viewed} viewed, ${files.length - viewed} left.`,
    ...(snapshot.notes.length ? [`${plural(snapshot.notes.filter((n) => !n.resolved).length, 'open private note')}.`] : []),
    ...(snapshot.pushWaiting
      ? ['New commits were pushed. The review still shows the version before them until the person refreshes.']
      : []),
    ...table('By status', files, (f) => STATUS_LABELS[f.status] ?? f.status),
    ...table('By type', files, extensionOf),
    ...table('By folder', files, folderOf),
    '',
    '## Most changed files',
    ...[...files]
      .sort((a, b) => lines(b) - lines(a))
      .slice(0, 15)
      .map(fileLine),
    ...(kinds.size
      ? [
          '',
          '## Files whose whole change is mechanical',
          `${plural(mechanical, 'file')} in all, ${plural(files.length - mechanical, 'file')} with other changes. The groups overlap, so do not add them up.`,
          ...[...kinds].sort((a, b) => b[1] - a[1]).map(([kind, n]) => `- ${kind}: ${plural(n, 'file')} (${KIND_LABELS[kind]})`),
        ]
      : []),
  ].join('\n')
}

/** Import moves that many files share, such as one namespace renamed everywhere. */
export function commonMoves(files: readonly ReviewFile[], limit = 8): string[] {
  const moves = files.flatMap((f) => summarizeChange(f).moves)
  return tally(moves, (m: PathMove) => `${m.from} → ${m.to}`)
    .slice(0, limit)
    .map(([move, group]) => `- ${move} (${group.length}×)`)
}

function pointLines({ label, hits, id }: AttentionPoint, limit: number): string[] {
  return [
    hits.length ? `## ${label} (${hits.length})` : `## ${label}`,
    ...hits.slice(0, limit).map((h) => {
      const at = h.line ? `:${h.line}${h.side === 'old' ? ' (removed)' : ''}` : ''
      return `- ${h.file}${at}${h.text ? `  ${h.text}` : ''}`
    }),
    ...(hits.length > limit ? [`- and ${hits.length - limit} more. Pass only: "${id}" to see them.`] : []),
  ]
}

export function watchReport(files: readonly ReviewFile[], only?: string): string {
  const points = attentionPoints(files)
  if (only) {
    const point = points.find((p) => p.id === only)
    return point ? pointLines(point, Number.POSITIVE_INFINITY).join('\n') : `Nothing found for "${only}".`
  }
  if (!points.length) return 'No pattern matched. That is not a review: read the changes that matter with read_diff.'
  return [
    'Found by pattern, so each one is a place to read, not a confirmed problem. Check with read_diff before you call it one.',
    ...points.flatMap((point) => ['', ...pointLines(point, 12)]),
  ].join('\n')
}

export interface DiffPage {
  text: string
  /** Where to go on from, when the file did not fit. */
  next?: number
}

/** A file's diff with the line numbers notes use: `old new | text`. */
export function diffPage(f: ReviewFile, from = 0, room = MAX_TEXT): DiffPage {
  const head = fileLine(f).slice(2)
  if (!f.patch)
    return {
      text: `## ${head}\n(no text diff: ${f.status === 'renamed' ? 'only the name changed' : 'binary, or too large for GitHub to show'})`,
    }
  const rows = parsePatch(f.patch)
  const out = [`## ${head}`]
  let used = head.length
  for (let i = from; i < rows.length; i++) {
    const r = rows[i]!
    const mark = r.kind === 'add' ? '+' : r.kind === 'del' ? '-' : ' '
    // One minified line would fill the whole answer.
    const text = r.text.length > 600 ? `${r.text.slice(0, 600)}… (${r.text.length} characters)` : r.text
    const line = r.kind === 'hunk' ? text : `${String(r.oldNo).padStart(5)} ${String(r.newNo).padStart(5)} ${mark}${text}`
    used += line.length + 1
    if (used > room && i > from) return { text: out.join('\n'), next: i }
    out.push(line)
  }
  return { text: out.join('\n') }
}

export interface SearchHit {
  file: string
  line: number
  side: 'new' | 'old'
  text: string
}

export function searchChanges(files: readonly ReviewFile[], pattern: RegExp, side: 'added' | 'removed' | 'both'): SearchHit[] {
  const hits: SearchHit[] = []
  for (const f of files) {
    if (!f.patch) continue
    for (const r of parsePatch(f.patch)) {
      if (r.kind !== 'add' && r.kind !== 'del') continue
      if ((side === 'added' && r.kind === 'del') || (side === 'removed' && r.kind === 'add') || !pattern.test(r.text)) continue
      hits.push({
        file: f.filename,
        line: Number(r.kind === 'add' ? r.newNo : r.oldNo),
        side: r.kind === 'add' ? 'new' : 'old',
        text: r.text.trim().slice(0, 200),
      })
    }
  }
  return hits
}

export function noteLine(n: Note): string {
  const range = n.startLine && n.startLine !== n.line ? `${n.startLine}-${n.line}` : `${n.line}`
  const flags = [n.side === 'old' && 'old side', n.resolved && 'resolved', n.postedUrl && 'posted on GitHub'].filter(Boolean).join(', ')
  return `- ${n.file}:${range}${flags ? ` (${flags})` : ''}: ${n.text}`
}
