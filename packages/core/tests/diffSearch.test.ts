import { describe, expect, it } from 'vitest'
import { findInDiff, parsePatch } from '../src'

const rows = parsePatch('@@ -4,3 +4,3 @@ total\n function total() {\n-  return total * Tax\n+  return total + tax + tax\n }\n')

describe('findInDiff', () => {
  it('finds unchanged, deleted and added lines, each with its own number', () => {
    expect(findInDiff(rows, 'TOTAL').map(({ side, line, col, kind }) => [side, line, col, kind])).toEqual([
      ['new', 4, 9, 'ctx'],
      ['old', 5, 9, 'del'],
      ['new', 5, 9, 'add'],
    ])
  })

  it('counts every place in a line and leaves out the line that names the hunk', () => {
    expect(findInDiff(rows, 'tax').map(({ row, col }) => [row, col])).toEqual([
      [2, 17],
      [3, 17],
      [3, 23],
    ])
    expect(findInDiff(rows, '@@')).toEqual([])
    expect(findInDiff(rows, '')).toEqual([])
  })

  it('keeps its place after letters that lower case would lengthen, and takes every space for a space', () => {
    const odd = parsePatch('@@ -0,0 +1,4 @@\n+İİ TAX\n+ΦΟΡΟΣ tax\n+return\u00a0tax\n+ضريبة tax')
    expect(findInDiff(odd, 'tax').map(({ line, col }) => [line, col])).toEqual([
      [1, 3],
      [2, 6],
      [3, 7],
      [4, 6],
    ])
    expect(findInDiff(odd, 'φορος')).toHaveLength(1)
    expect(findInDiff(odd, 'return tax')).toHaveLength(1)
    expect(findInDiff(odd, 'ضريبة')).toHaveLength(1)
  })
})
