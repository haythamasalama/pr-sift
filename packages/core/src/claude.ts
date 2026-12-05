import { noteContext } from './notes'
import { describeLines, startOf } from './range'
import type { Note, PrFile, PrRef } from './types'

export interface ClaudeComment {
  author: string
  body: string
  file?: string
  line?: number
}

export interface ClaudeContextInput {
  pr: PrRef
  title: string
  description: string
  notes: Note[]
  files: PrFile[]
  comments: ClaudeComment[]
}

export const CLAUDE_SYSTEM = [
  'You help a developer review a GitHub pull request inside PR Sift, a code review extension.',
  'The pull request, its diff, the reviewer’s private notes and the comments so far are in the first message.',
  'You cannot run commands or open files: answer from what you were given, and say so when something you need is not there.',
  'Be direct and specific. Name files and line numbers. Prefer short answers; use a code block for any code you propose.',
  'Reply in the language the reviewer writes in.',
].join('\n')

const DIFF_BUDGET = 160_000

function notesSection(notes: Note[], files: PrFile[]): string[] {
  const open = notes.filter((n) => !n.resolved).sort((a, b) => a.file.localeCompare(b.file) || startOf(a) - startOf(b))
  if (!open.length) return []
  const patches = new Map(files.map((f) => [f.filename, f.patch]))
  const out = ['', '# My private notes']
  for (const n of open) out.push('', ...noteBlock(n, patches.get(n.file)))
  return out
}

function noteBlock(n: Note, patch: string | undefined): string[] {
  return [
    `## ${n.file}, ${describeLines(n)} (${n.side === 'new' ? 'new code' : 'removed code'})`,
    '```diff',
    noteContext(patch, n),
    '```',
    `Note: ${n.text}`,
  ]
}

function diffSection(files: PrFile[], budget: number): string[] {
  const out = ['', '# Diff']
  const left: string[] = []
  let used = 0
  for (const f of files) {
    const head = `## ${f.filename} (${f.status}, +${f.additions} −${f.deletions})`
    const patch = f.patch ?? ''
    if (!patch || used + patch.length > budget) {
      left.push(`- ${f.filename} (${f.status}, +${f.additions} −${f.deletions})${patch ? '' : ', no text diff'}`)
      continue
    }
    used += patch.length
    out.push('', head, '```diff', patch, '```')
  }
  if (left.length) out.push('', 'Files whose diff is not included here:', ...left)
  return out
}

/** The first message of a conversation: everything Claude needs to know about the pull request. */
export function buildClaudeContext(input: ClaudeContextInput, budget = DIFF_BUDGET): string {
  const { pr, title, description, notes, files, comments } = input
  const out = [
    `# Pull request ${pr.owner}/${pr.repo}#${pr.number}: ${title}`,
    `https://github.com/${pr.owner}/${pr.repo}/pull/${pr.number}`,
  ]
  if (description.trim()) out.push('', '# Description', description.trim())
  out.push(...notesSection(notes, files))
  if (comments.length) {
    out.push('', '# Comments on GitHub')
    for (const c of comments) out.push('', `${c.author}${c.file ? ` on ${c.file}${c.line ? `:${c.line}` : ''}` : ''}:`, c.body.trim())
  }
  out.push(...diffSection(files, budget))
  return out.join('\n')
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
