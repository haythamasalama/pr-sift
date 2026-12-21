import { describe, expect, it } from 'vitest'
import {
  buildClaudeContext,
  buildClaudeSystem,
  claudeContextParts,
  claudeMessage,
  classifyClaudeError,
  noteHunk,
  parseInline,
  parseMarkdown,
} from '../src/claude'
import type { Note } from '../src/types'
import { PR, file } from '../src/testing'

const note = (overrides: Partial<Note> = {}): Note => ({
  id: '1',
  file: 'src/a.php',
  side: 'new',
  line: 2,
  lineText: 'use New;',
  quote: '',
  text: 'Why?',
  createdAt: 0,
  ...overrides,
})

describe('buildClaudeContext', () => {
  const files = [file('src/a.php', { patch: '@@ -1,2 +1,2 @@\n ctx\n+use New;' }), file('src/big.php', { patch: 'x'.repeat(50) })]
  const input = {
    pr: PR,
    title: 'Fix it',
    description: 'Body',
    notes: [note(), note({ id: '2', text: 'Done one', resolved: true })],
    files,
    comments: [{ author: 'ana', body: 'LGTM', file: 'src/a.php', line: 2 }],
    meta: { author: 'alex', base: 'main', head: 'fix/it', commits: ['First', 'Second'] },
  }

  it('names the pull request, its branches, commits and every file', () => {
    const text = buildClaudeContext(input)
    expect(text).toContain('# Pull request o/r#7: Fix it')
    expect(text).toContain('Author: alex')
    expect(text).toContain('Branches: fix/it into main')
    expect(text).toContain('## Commits (2)\n1. First\n2. Second')
    expect(text).toContain('## Changed files (2)\n- src/a.php')
    expect(text).toContain('# Description\nBody')
    expect(text).toContain('Note: Why?')
    expect(text).not.toContain('Done one')
    expect(text).toContain('ana on src/a.php:2:\nLGTM')
    expect(text).toContain('```diff\n@@ -1,2 +1,2 @@')
  })

  it('leaves out the parts the reviewer turned off', () => {
    const text = buildClaudeContext(input, { description: false, diff: false, notes: true, comments: false, wholeFiles: false })
    expect(text).not.toContain('# Description')
    expect(text).not.toContain('# Diff')
    expect(text).not.toContain('LGTM')
    expect(text).toContain('Note: Why?')
  })

  it('adds whole files when asked and they were loaded', () => {
    const text = buildClaudeContext(
      { ...input, contents: { 'src/a.php': '<?php\nuse New;' } },
      { description: true, diff: true, notes: true, comments: true, wholeFiles: true },
    )
    expect(text).toContain('# Whole files at the head commit\n\n## src/a.php\n```\n<?php\nuse New;\n```')
  })

  it('lists each part with its size', () => {
    const parts = claudeContextParts(input)
    expect(parts.map((p) => [p.id, p.label])).toEqual([
      ['pr', 'Title, author, branches, 2 commits, 2 file names'],
      ['description', 'Description'],
      ['diff', 'Diff of 2 files'],
      ['notes', '1 open note'],
      ['comments', '1 GitHub comment'],
      ['wholeFiles', 'Whole files, not only the changed lines'],
    ])
    expect(parts.every((p) => p.id === 'wholeFiles' || p.size > 0)).toBe(true)
  })
})

describe('buildClaudeSystem', () => {
  it('names the pull request and adds the reviewer’s instructions', () => {
    const text = buildClaudeSystem({ pr: PR, title: 'Fix it', meta: { author: 'alex', head: 'fix/it', base: 'main' } }, 'Be strict.')
    expect(text).toContain('o/r#7, "Fix it" by alex (fix/it into main)')
    expect(text.endsWith('The reviewer’s own instructions:\nBe strict.')).toBe(true)
  })
})

describe('noteHunk', () => {
  const patch = '@@ -1,3 +1,3 @@\n a\n-b\n+B\n c\n@@ -10,2 +10,2 @@\n x\n-y\n+Y'
  it('gives the whole hunk around a note', () => {
    expect(noteHunk(patch, note({ side: 'new', line: 2 }))).toBe(' a\n-b\n+B\n c')
    expect(noteHunk(patch, note({ side: 'old', line: 11 }))).toBe(' x\n-y\n+Y')
    expect(noteHunk(patch, note({ side: 'new', line: 10 }))).toBe(' x\n-y\n+Y')
  })
})

describe('claudeMessage', () => {
  it('puts the context first and the question last', () => {
    expect(claudeMessage('  Is this safe? ', { context: 'CTX' })).toBe('CTX\n\n---\n\nIs this safe?')
  })

  it('quotes the note being discussed', () => {
    const text = claudeMessage('Why?', {
      about: note({ text: 'Rounding' }),
      files: [file('src/a.php', { patch: '@@ -1 +1,2 @@\n ctx\n+use New;' })],
    })
    expect(text).toContain('About this note of mine:')
    expect(text).toContain('+use New;')
    expect(text).toContain('Note: Rounding')
  })
})

describe('classifyClaudeError', () => {
  it.each([
    ['Failed to authenticate: this login reached its time limit', 'auth'],
    ['Claude AI usage limit reached|1764957600', 'limit'],
    ['Specified native messaging host not found.', 'missing'],
    ['Something odd', 'other'],
  ])('%s', (text, kind) => expect(classifyClaudeError(text)).toBe(kind))
})

describe('parseMarkdown', () => {
  it('reads paragraphs, headings, lists, quotes and code', () => {
    const blocks = parseMarkdown('# Title\nOne\ntwo\n\n- a\n- b\n1. c\n> q\n```php\n$a = 1;\n```')
    expect(blocks.map((b) => b.type)).toEqual(['h', 'p', 'list', 'list', 'quote', 'code'])
    expect(blocks[1]).toEqual({ type: 'p', inline: [{ t: 'text', text: 'One two' }] })
    expect(blocks[2]).toMatchObject({ ordered: false, items: [[{ t: 'text', text: 'a' }], [{ t: 'text', text: 'b' }]] })
    expect(blocks[5]).toEqual({ type: 'code', lang: 'php', text: '$a = 1;', open: false })
  })

  it('keeps a code block that is still streaming open', () => {
    expect(parseMarkdown('```ts\nconst a')).toEqual([{ type: 'code', lang: 'ts', text: 'const a', open: true }])
  })

  it('reads inline code, bold, emphasis and only http links', () => {
    expect(parseInline('Use `round()` **now**, *maybe* [docs](https://php.net) [x](javascript:alert(1))')).toEqual([
      { t: 'text', text: 'Use ' },
      { t: 'code', text: 'round()' },
      { t: 'text', text: ' ' },
      { t: 'strong', text: 'now' },
      { t: 'text', text: ', ' },
      { t: 'em', text: 'maybe' },
      { t: 'text', text: ' ' },
      { t: 'link', text: 'docs', href: 'https://php.net' },
      { t: 'text', text: ' [x](javascript:alert(1))' },
    ])
  })
})
