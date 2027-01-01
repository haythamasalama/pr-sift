import { describe, expect, it } from 'vitest'
import { compareFiles } from '../../../src/features/code/compare'

/** Both sides as rows that stand level: a line of its own is marked, and an empty row is a dash. */
function level(first: string[], second: string[]) {
  const sides = compareFiles(first, second)
  const [left, right] = [first, second].map((lines, side) => {
    const { gaps, changed } = sides[side]!
    const rows: string[] = []
    for (let i = 0; i <= lines.length; i++) {
      for (let n = 0; n < (gaps.get(i) ?? 0); n++) rows.push('-')
      if (i < lines.length) rows.push((changed.some((run) => i >= run.from && i < run.to) ? '!' : '') + lines[i])
    }
    return rows
  })
  return { left: left!, right: right! }
}
const rows = (text: string) => text.split(' ')

describe('compareFiles', () => {
  it('leaves two equal files as they are', () => {
    expect(compareFiles(['a', 'b'], ['a', 'b'])).toEqual([
      { gaps: new Map(), changed: [] },
      { gaps: new Map(), changed: [] },
    ])
  })

  it('keeps equal lines level around what was added, taken away and changed', () => {
    expect(level(rows('a b c d'), rows('a x y c d e'))).toEqual({ left: rows('a !b - c d -'), right: rows('a !x !y c d !e') })
    expect(level(rows('a b c'), rows('c'))).toEqual({ left: rows('!a !b c'), right: rows('- - c') })
    expect(level([], rows('a b'))).toEqual({ left: rows('- -'), right: rows('!a !b') })
  })

  it('finds lines that stand many times by trying every way', () => {
    const { left, right } = level(rows('} a } b }'), rows('} } b } }'))
    expect(left).toHaveLength(right.length)
    left.forEach((row, i) => !/^[!-]/.test(row) && expect(right[i]).toBe(row))
  })

  it('is right on any two files, and fast on long ones', () => {
    let seed = 7
    const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below
    for (let round = 0; round < 200; round++) {
      const file = () => Array.from({ length: random(30) }, () => String(random(12)))
      const [first, second] = [file(), file()]
      const { left, right } = level(first, second)
      expect(left).toHaveLength(right.length)
      left.forEach((row, i) => {
        if (/^[!-]/.test(row)) expect(right[i]).toMatch(/^[!-]/)
        else expect(right[i]).toBe(row)
      })
      expect(left.filter((row) => row !== '-').map((row) => row.replace('!', ''))).toEqual(first)
    }
    const long = Array.from({ length: 50_000 }, (_, i) => `line ${i % 7 ? i : ''}`)
    const before = performance.now()
    compareFiles(
      long,
      long.filter((_, i) => i % 13),
    )
    expect(performance.now() - before).toBeLessThan(2000)
  })
})
