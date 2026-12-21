import { noteContext } from './notes'
import { describeLines, startOf } from './range'
import type { Note, PrFile, PrRef } from './types'

export interface ClaudeComment {
  author: string
  body: string
  file?: string
  line?: number
}

export interface ClaudePrMeta {
  author?: string
  base?: string
  head?: string
  state?: string
  /** Commit subjects, oldest first. */
  commits?: string[]
}

export interface ClaudeContextInput {
  pr: PrRef
  title: string
  description: string
  notes: Note[]
  files: PrFile[]
  comments: ClaudeComment[]
  meta?: ClaudePrMeta
  /** Whole files at the head commit, by path, when the reviewer asked for them. */
  contents?: Record<string, string>
}

export interface ClaudeContextOptions {
  description: boolean
  diff: boolean
  notes: boolean
  comments: boolean
  wholeFiles: boolean
}

export const CLAUDE_CONTEXT_DEFAULTS: ClaudeContextOptions = {
  description: true,
  diff: true,
  notes: true,
  comments: true,
  wholeFiles: false,
}

export type ClaudePartId = 'pr' | keyof ClaudeContextOptions

export interface ClaudeContextPart {
  id: ClaudePartId
  label: string
  /** Characters this part adds to the first message. */
  size: number
  lines: string[]
}

const DIFF_BUDGET = 160_000
const FILES_BUDGET = 200_000
const HUNK_LINES = 80

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const stat = (f: PrFile) => `${f.status}, +${f.additions} −${f.deletions}`

/** The hunk a note sits in, so Claude sees the change around it, cut to a window around the note when it is long. */
export function noteHunk(patch: string | undefined, note: Note): string {
  if (!patch) return noteContext(patch, note)
  const lines = patch.replace(/\n$/, '').split('\n')
  let oldNo = 0
  let newNo = 0
  let hunkStart = -1
  let at = -1
  let hunkEnd = lines.length
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const head = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/)
    if (head) {
      if (at !== -1) {
        hunkEnd = i
        break
      }
      oldNo = Number(head[1])
      newNo = Number(head[2])
      hunkStart = i
      continue
    }
    const removed = line.startsWith('-')
    const added = line.startsWith('+')
    const no = note.side === 'new' ? newNo : oldNo
    const matches = (note.side === 'new' ? !removed : !added) && no === note.line
    if (!added) oldNo++
    if (!removed) newNo++
    if (matches && at === -1) at = i
  }
  if (at === -1) return noteContext(patch, note)
  const from = Math.max(hunkStart + 1, at - HUNK_LINES / 2)
  const to = Math.min(hunkEnd, from + HUNK_LINES)
  return lines.slice(from, to).join('\n')
}

function noteBlock(n: Note, patch: string | undefined): string[] {
  return [
    `## ${n.file}, ${describeLines(n)} (${n.side === 'new' ? 'new code' : 'removed code'})`,
    `The note is on: \`${n.lineText.trim().replace(/`/g, "'")}\``,
    '```diff',
    noteHunk(patch, n),
    '```',
    ...(n.quote ? [`Selected: \`${n.quote.replace(/`/g, "'")}\``] : []),
    `Note: ${n.text}`,
  ]
}

function prPart(input: ClaudeContextInput): ClaudeContextPart {
  const { pr, title, meta = {}, files } = input
  const commits = meta.commits ?? []
  const lines = [
    `# Pull request ${pr.owner}/${pr.repo}#${pr.number}: ${title}`,
    `URL: https://github.com/${pr.owner}/${pr.repo}/pull/${pr.number}`,
  ]
  if (meta.author) lines.push(`Author: ${meta.author}`)
  if (meta.head || meta.base) lines.push(`Branches: ${meta.head ?? '?'} into ${meta.base ?? '?'}`)
  if (meta.state) lines.push(`State: ${meta.state}`)
  if (commits.length) lines.push('', `## Commits (${commits.length})`, ...commits.map((c, i) => `${i + 1}. ${c}`))
  lines.push('', `## Changed files (${files.length})`, ...files.map((f) => `- ${f.filename} (${stat(f)})`))
  const bits = ['Title, author, branches']
  if (commits.length) bits.push(plural(commits.length, 'commit'))
  bits.push(plural(files.length, 'file name'))
  return { id: 'pr', label: bits.join(', '), size: 0, lines }
}

function diffLines(files: PrFile[]): string[] {
  const out = ['# Diff']
  const left: string[] = []
  let used = 0
  for (const f of files) {
    const patch = f.patch ?? ''
    if (!patch || used + patch.length > DIFF_BUDGET) {
      left.push(`- ${f.filename}${patch ? ' (too long to include)' : ' (no text diff)'}`)
      continue
    }
    used += patch.length
    out.push('', `## ${f.filename} (${stat(f)})`, '```diff', patch, '```')
  }
  if (left.length) out.push('', 'Diff not included for:', ...left)
  return out
}

function filesLines(contents: Record<string, string>): string[] {
  const out = ['# Whole files at the head commit']
  let used = 0
  for (const [path, text] of Object.entries(contents)) {
    if (used + text.length > FILES_BUDGET) {
      out.push('', `## ${path}`, '(left out: too long)')
      continue
    }
    used += text.length
    out.push('', `## ${path}`, '```', text, '```')
  }
  return out
}

/** Every part of the first message, with its size, so the panel can show what Claude knows and let the reviewer choose. */
export function claudeContextParts(input: ClaudeContextInput): ClaudeContextPart[] {
  const open = input.notes.filter((n) => !n.resolved).sort((a, b) => a.file.localeCompare(b.file) || startOf(a) - startOf(b))
  const patches = new Map(input.files.map((f) => [f.filename, f.patch]))
  const parts: ClaudeContextPart[] = [prPart(input)]
  if (input.description.trim())
    parts.push({ id: 'description', label: 'Description', size: 0, lines: ['# Description', input.description.trim()] })
  parts.push({ id: 'diff', label: `Diff of ${plural(input.files.length, 'file')}`, size: 0, lines: diffLines(input.files) })
  if (open.length)
    parts.push({
      id: 'notes',
      label: plural(open.length, 'open note'),
      size: 0,
      lines: ['# My private notes', ...open.flatMap((n) => ['', ...noteBlock(n, patches.get(n.file))])],
    })
  if (input.comments.length)
    parts.push({
      id: 'comments',
      label: plural(input.comments.length, 'GitHub comment'),
      size: 0,
      lines: [
        '# Comments on GitHub',
        ...input.comments.flatMap((c) => ['', `${c.author}${c.file ? ` on ${c.file}${c.line ? `:${c.line}` : ''}` : ''}:`, c.body.trim()]),
      ],
    })
  parts.push({
    id: 'wholeFiles',
    label: 'Whole files, not only the changed lines',
    size: 0,
    lines: input.contents ? filesLines(input.contents) : [],
  })
  for (const p of parts) p.size = p.lines.join('\n').length
  return parts
}

/** The first message of a conversation: the parts the reviewer kept. */
export function buildClaudeContext(input: ClaudeContextInput, options: ClaudeContextOptions = CLAUDE_CONTEXT_DEFAULTS): string {
  return claudeContextParts(input)
    .filter((p) => p.id === 'pr' || options[p.id])
    .filter((p) => p.lines.length)
    .map((p) => p.lines.join('\n'))
    .join('\n\n')
}

/** Who Claude is and which pull request it is looking at, so every answer is about this one. */
export function buildClaudeSystem(input: Pick<ClaudeContextInput, 'pr' | 'title' | 'meta'>, instructions = ''): string {
  const { pr, title, meta = {} } = input
  const lines = [
    `You are a senior engineer helping a reviewer review GitHub pull request ${pr.owner}/${pr.repo}#${pr.number}, "${title}"${meta.author ? ` by ${meta.author}` : ''}${meta.head && meta.base ? ` (${meta.head} into ${meta.base})` : ''}.`,
    'You are inside PR Sift, the reviewer’s code review tool. The first message holds this pull request: its details, the diff, the reviewer’s private notes and the comments on GitHub.',
    'Everything you say is about this pull request unless the reviewer asks otherwise.',
    'You cannot run commands, open files or browse: answer from what you were given, and say plainly what you would need when something is missing.',
    'When the reviewer asks about a note, look at the exact lines it is on, decide whether the concern is real, and explain why with the code.',
    'Be direct and specific: name files and line numbers, quote the lines you mean, and propose code in a fenced block with its language.',
    'Keep answers short unless asked for detail. No preamble.',
    'Reply in the language the reviewer writes in. Keep code, identifiers and file names as they are.',
  ]
  if (instructions.trim()) lines.push('', 'The reviewer’s own instructions:', instructions.trim())
  return lines.join('\n')
}

/** What is sent for one question: the context first time only, then any notes attached to this question. */
export function claudeMessage(question: string, opts: { context?: string; about?: Note; files?: PrFile[] } = {}): string {
  const parts: string[] = []
  if (opts.context) parts.push(opts.context, '', '---', '')
  if (opts.about) {
    const patch = opts.files?.find((f) => f.filename === opts.about!.file)?.patch
    parts.push('About this note of mine:', ...noteBlock(opts.about, patch), '')
  }
  parts.push(question.trim())
  return parts.join('\n')
}

export type ClaudeProblem = 'auth' | 'limit' | 'missing' | 'other'

export function classifyClaudeError(text: string): ClaudeProblem {
  if (/not installed|ENOENT|native messaging host not found|host not found/i.test(text)) return 'missing'
  if (/authenticat|log ?in|sign ?in|logged out|oauth|token (has )?expired/i.test(text)) return 'auth'
  if (/usage limit|rate limit|limit reached|out of (extra )?usage|5-hour limit|weekly limit/i.test(text)) return 'limit'
  return 'other'
}

export type MdInline =
  | { t: 'text'; text: string }
  | { t: 'code'; text: string }
  | { t: 'strong'; text: string }
  | { t: 'em'; text: string }
  | { t: 'link'; text: string; href: string }

export type MdBlock =
  | { type: 'p'; inline: MdInline[] }
  | { type: 'h'; inline: MdInline[] }
  | { type: 'quote'; inline: MdInline[] }
  | { type: 'list'; ordered: boolean; items: MdInline[][] }
  | { type: 'code'; lang: string; text: string; open: boolean }

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\(https?:\/\/[^)\s]+\))|(\*[^*\n]+\*|_[^_\n]+_)/g

export function parseInline(text: string): MdInline[] {
  const out: MdInline[] = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push({ t: 'text', text: text.slice(last, m.index) })
    const s = m[0]
    if (m[1]) out.push({ t: 'code', text: s.slice(1, -1) })
    else if (m[2]) out.push({ t: 'strong', text: s.slice(2, -2) })
    else if (m[3]) {
      const close = s.indexOf('](')
      out.push({ t: 'link', text: s.slice(1, close), href: s.slice(close + 2, -1) })
    } else out.push({ t: 'em', text: s.slice(1, -1) })
    last = m.index + s.length
  }
  if (last < text.length) out.push({ t: 'text', text: text.slice(last) })
  return out
}

/** A small Markdown reader for Claude's answers. It builds data, never HTML, so nothing it reads can run. */
export function parseMarkdown(source: string): MdBlock[] {
  const blocks: MdBlock[] = []
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ type: 'p', inline: parseInline(para.join(' ')) })
    para = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const fence = line.match(/^\s*```\s*([\w+#.-]*)/)
    if (fence) {
      flush()
      const body: string[] = []
      let open = true
      while (++i < lines.length) {
        if (/^\s*```\s*$/.test(lines[i]!)) {
          open = false
          break
        }
        body.push(lines[i]!)
      }
      blocks.push({ type: 'code', lang: fence[1] ?? '', text: body.join('\n'), open })
      continue
    }
    if (!line.trim()) {
      flush()
      continue
    }
    const heading = line.match(/^#{1,6}\s+(.*)$/)
    if (heading) {
      flush()
      blocks.push({ type: 'h', inline: parseInline(heading[1]!) })
      continue
    }
    const quote = line.match(/^>\s?(.*)$/)
    if (quote) {
      flush()
      blocks.push({ type: 'quote', inline: parseInline(quote[1]!) })
      continue
    }
    const item = line.match(/^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/)
    if (item) {
      flush()
      const ordered = Boolean(item[2])
      const prev = blocks.at(-1)
      if (prev?.type === 'list' && prev.ordered === ordered) prev.items.push(parseInline(item[3]!))
      else blocks.push({ type: 'list', ordered, items: [parseInline(item[3]!)] })
      continue
    }
    const prev = blocks.at(-1)
    if (!para.length && prev?.type === 'list' && /^\s{2,}\S/.test(line)) {
      prev.items.at(-1)!.push({ t: 'text', text: ' ' }, ...parseInline(line.trim()))
      continue
    }
    para.push(line.trim())
  }
  flush()
  return blocks
}
