import { describe, expect, it } from 'vitest'
import { compareVersions, unseenNews } from '../src/news'

describe('compareVersions', () => {
  it.each([
    ['1.10.0', '1.9.0', 1],
    ['1.9.0', '1.10.0', -1],
    ['1.2', '1.2.0', 0],
    ['2.0.0', '1.99.99', 1],
  ])('%s against %s: %s', (a, b, expected) => {
    expect(compareVersions(a, b)).toBe(expected)
  })
})

describe('unseenNews', () => {
  const NEWS = [
    { id: 'pulls', since: '1.10.0' },
    { id: 'ai', since: '1.11.0' },
    { id: 'later', since: '1.12.0' },
  ]
  const ids = (options: Parameters<typeof unseenNews>[1]) => unseenNews(NEWS, options).map((n) => n.id)

  it('shows what came between the version you had and the one you have', () => {
    expect(ids({ from: '1.10.0', current: '1.11.0' })).toEqual(['ai'])
    expect(ids({ from: '1.9.0', current: '1.11.0' })).toEqual(['pulls', 'ai'])
  })

  it('shows nothing to a new user, or when the version you had is unknown', () => {
    expect(ids({ from: '1.11.0', current: '1.11.0' })).toEqual([])
    expect(ids({ current: '1.11.0' })).toEqual([])
  })

  it('leaves out what was seen', () => {
    expect(ids({ from: '1.9.0', current: '1.12.0', seen: ['ai'] })).toEqual(['pulls', 'later'])
  })
})
