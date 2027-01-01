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
})
