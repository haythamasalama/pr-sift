import { describe, expect, it } from 'vitest'
import { prFromPath } from '../../src/lib/prPath'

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
