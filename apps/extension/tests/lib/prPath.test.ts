import { describe, expect, it } from 'vitest'
import { asksForClosed, prFromPath, pullListFromPath } from '../../src/lib/prPath'

describe('prFromPath', () => {
  it('reads the pull request on its pages', () => {
    for (const path of ['/o/r/pull/7', '/o/r/pull/7/files', '/o/r/pull/7/commits', '/o/r/pull/7/checks', '/o/r/pull/7/changes'])
      expect(prFromPath(path)).toEqual({ owner: 'o', repo: 'r', number: 7 })
  })

  it("leaves GitHub's conflict editor alone", () => {
    expect(prFromPath('/o/r/pull/7/conflicts')).toBeNull()
  })

  it('ignores pages that are not pull requests', () => {
    expect(prFromPath('/o/r/issues/7')).toBeNull()
    expect(prFromPath('/o/r/pulls')).toBeNull()
  })
})

describe('pullListFromPath', () => {
  it.each([
    ['/acme/shop/pulls', { scope: 'repo', owner: 'acme', repo: 'shop' }],
    ['/acme/shop/pulls/', { scope: 'repo', owner: 'acme', repo: 'shop' }],
    ['/acme/shop/pulls/samchen', { scope: 'repo', owner: 'acme', repo: 'shop' }],
    ['/pulls', { scope: 'all' }],
    ['/pulls/review-requested', { scope: 'all' }],
    ['/acme/shop/pull/12', null],
    ['/acme/shop/issues', null],
    ['/acme/pulls', null],
    ['/orgs/acme/pulls', null],
  ])('reads %s', (path, list) => expect(pullListFromPath(path)).toEqual(list))

  it('knows when GitHub was asked for closed or merged ones', () => {
    expect(asksForClosed('?q=is%3Apr+is%3Aclosed')).toBe(true)
    expect(asksForClosed('?q=is%3Apr+is%3Amerged+author%3Asam')).toBe(true)
    expect(asksForClosed('?q=is%3Apr+is%3Aopen')).toBe(false)
    expect(asksForClosed('')).toBe(false)
  })
})
