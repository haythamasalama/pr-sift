import { describe, expect, it } from 'vitest'
import { attentionPoints, queryFiles, summarizeChange } from '../src'
import type { PrFile } from '../src'

function change(filename: string, lines: string[], over: Partial<PrFile> = {}): PrFile {
  return {
    filename,
    status: 'modified',
    additions: lines.filter((l) => l.startsWith('+')).length,
    deletions: lines.filter((l) => l.startsWith('-')).length,
    patch: ['@@ -1,20 +1,20 @@', ...lines].join('\n'),
    ...over,
  } as PrFile
}
const kinds = (name: string, lines: string[], over?: Partial<PrFile>) => summarizeChange(change(name, lines, over)).kinds

describe('summarizeChange', () => {
  it('sees a PHP use path that moved', () => {
    const s = summarizeChange(change('a.php', [' <?php', '-use App\\Models\\Order;', '+use Domain\\Order\\Models\\Order;', ' class A {}']))
    expect(s.kinds).toContain('import_paths')
    expect(s.moves).toEqual([{ from: 'App\\Models\\Order', to: 'Domain\\Order\\Models\\Order' }])
  })

  it('does not call a new or different import a path change', () => {
    expect(kinds('a.php', ['-use App\\Order;', '+use App\\Invoice;'])).toEqual(['imports', 'imports_and_namespace'])
    expect(kinds('a.php', ['+use App\\Invoice;'])).toEqual(['imports', 'imports_and_namespace'])
    expect(kinds('a.ts', ["-import { a } from './x'", "+import { a, b } from './y'"])).not.toContain('import_paths')
    expect(kinds('a.php', ['-use App\\A as One;', '+use Domain\\A as Two;'])).not.toContain('import_paths')
  })

  it('never takes a trait or a closure for an import', () => {
    expect(kinds('a.php', ['-    use OldTrait;', '+    use NewTrait;'])).toEqual([])
    expect(kinds('a.php', ['-$f = function () use ($a) {', '+$f = function () use ($b) {'])).toEqual([])
  })

  it('gives no kind when any other line changed', () => {
    expect(kinds('a.php', ['-use App\\Order;', '+use Domain\\Order;', '-$a = 1;', '+$a = 2;'])).toEqual([])
  })

  it('follows an import over several lines', () => {
    expect(kinds('a.ts', [' import {', '   one,', '   two,', "-} from '@/old'", "+} from '@/new'"])).toContain('import_paths')
    expect(kinds('a.ts', [' import {', '   one,', '+  two,', " } from '@/old'"])).toEqual(['imports', 'imports_and_namespace'])
  })

  it('knows other languages', () => {
    expect(kinds('a.py', ['-from app.models import Order', '+from domain.models import Order'])).toContain('import_paths')
    expect(kinds('A.java', ['-import com.old.Order;', '+import com.next.Order;'])).toContain('import_paths')
    expect(kinds('a.vue', ["-import Card from '@/ui/Card.vue'", "+import Card from '@/components/Card.vue'"])).toContain('import_paths')
    expect(kinds('a.js', ["-const x = require('./a/x')", "+const x = require('./b/x')"])).toContain('import_paths')
  })

  it('keeps namespace moves apart from plain imports', () => {
    const lines = ['-namespace App\\Models;', '+namespace Domain\\Models;', '-use App\\A;', '+use Domain\\A;']
    expect(kinds('a.php', lines)).toEqual(['imports_and_namespace'])
  })

  it('sees whitespace, except where indentation is code', () => {
    expect(kinds('a.ts', ['-  const a = 1', '+    const a = 1', '+'])).toEqual(['whitespace'])
    expect(kinds('a.py', ['-  a = 1', '+    a = 1'])).toEqual([])
  })

  it('sees comments, except the ones tools read', () => {
    expect(kinds('a.ts', ['-// old', '+// new'])).toEqual(['comments'])
    expect(kinds('a.ts', ['+// @ts-ignore'])).toEqual([])
    expect(kinds('a.php', ['+#[Pure]'])).toEqual([])
    expect(kinds('a.ts', ['+/* note */ run()'])).toEqual([])
    expect(kinds('a.c', ['+*pointer = 1;'])).toEqual([])
  })

  it('claims nothing about a missing or cut patch', () => {
    expect(kinds('a.php', ['-use App\\Order;', '+use Domain\\Order;'], { additions: 9 })).toEqual([])
    expect(summarizeChange(change('a.php', [], { patch: undefined, additions: 5 })).kinds).toEqual([])
    expect(summarizeChange(change('a.php', [], { patch: undefined, status: 'renamed' })).kinds).toEqual(['rename_only'])
  })
})

describe('queryFiles', () => {
  const files = [
    { ...change('src/a.ts', ['-old()', '+next()']), viewed: true },
    change('src/b.php', ['-use App\\A;', '+use Domain\\A;']),
    change('tests/a.test.ts', ['+it("x", () => {})']),
  ]
  const names = (query: Parameters<typeof queryFiles>[1]) => queryFiles(files, query).map((f) => f.filename)

  it('filters by type, path, group, state and size', () => {
    expect(names({ extensions: ['ts'] })).toEqual(['src/a.ts', 'tests/a.test.ts'])
    expect(names({ paths: ['src/**'], exclude: ['**/*.php'] })).toEqual(['src/a.ts'])
    expect(names({ categories: ['tests'] })).toEqual(['tests/a.test.ts'])
    expect(names({ viewed: false })).toEqual(['src/b.php', 'tests/a.test.ts'])
    expect(names({ minLines: 2 })).toEqual(['src/a.ts', 'src/b.php'])
  })

  it('filters by what the change is', () => {
    expect(names({ change: ['import_paths'] })).toEqual(['src/b.php'])
    expect(names({ replaced: { from: 'old', to: 'next' } })).toEqual(['src/a.ts'])
    expect(names({ everyLine: '^use ' })).toEqual(['src/b.php'])
    expect(names({ anyLine: 'next' })).toEqual(['src/a.ts'])
    expect(() => names({ anyLine: '(' })).toThrow('Not a valid regular expression')
  })
})

describe('attentionPoints', () => {
  const ids = (...files: PrFile[]) => attentionPoints(files).map((p) => p.id)

  it('points at the line', () => {
    const [point] = attentionPoints([change('src/a.ts', [' a', '+console.log(a)'])])
    expect(point).toMatchObject({ id: 'debug', hits: [{ file: 'src/a.ts', line: 2, side: 'new' }] })
  })

  it('never repeats a secret', () => {
    const points = attentionPoints([change('src/a.ts', ["+const apiKey = 'abcd1234efgh'"])])
    expect(points[0]!.id).toBe('secrets')
    expect(JSON.stringify(points)).not.toContain('abcd1234efgh')
  })

  it('notices missing tests, and stays quiet when there are some', () => {
    expect(ids(change('src/a.ts', ['+a()']))).toContain('no-tests')
    expect(ids(change('src/a.ts', ['+a()']), change('tests/a.test.ts', ['+b()']))).toEqual([])
  })
})
