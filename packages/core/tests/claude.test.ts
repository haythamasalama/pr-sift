import { describe, expect, it } from 'vitest'
import { buildClaudeContext, claudeMessage, classifyClaudeError, parseInline, parseMarkdown } from '../src/claude'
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

  it('includes the description, open notes, comments and diff', () => {
    const text = buildClaudeContext({
      pr: PR,
      title: 'Fix it',
      description: 'Body',
      notes: [note(), note({ id: '2', text: 'Done one', resolved: true })],
      files,
      comments: [{ author: 'ana', body: 'LGTM', file: 'src/a.php', line: 2 }],
    })
    expect(text).toContain('# Pull request o/r#7: Fix it')
    expect(text).toContain('# Description\nBody')
    expect(text).toContain('Note: Why?')
    expect(text).not.toContain('Done one')
    expect(text).toContain('ana on src/a.php:2:\nLGTM')
    expect(text).toContain('```diff\n@@ -1,2 +1,2 @@')
  })

  it('lists files whose diff does not fit the budget', () => {
    const text = buildClaudeContext({ pr: PR, title: 't', description: '', notes: [], files, comments: [] }, 30)
    expect(text).toContain('## src/a.php')
    expect(text).toContain('Files whose diff is not included here:\n- src/big.php')
    expect(text).not.toContain('# Description')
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
