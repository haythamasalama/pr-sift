import { afterEach, describe, expect, it, vi } from 'vitest'
import { pullItem } from '@pr-sift/core/testing'
import { mergePull } from '../../../src/features/pulls/mergePull'
import { installChrome } from '../../helpers/chrome'

afterEach(() => vi.useRealTimers())

const PULL = pullItem(1, { state: { mergeState: 'CLEAN' } })

function github(pull: object = {}, answers: object[] = [{ ok: true, status: 200, data: { sha: 'merged1' } }]) {
  const merges: unknown[] = []
  installChrome((message) => {
    if (message.type !== 'gh') return undefined
    const path = String(message.path)
    if (path.endsWith('/merge')) {
      merges.push(message.body)
      return answers.shift()
    }
    if (path.includes('/commits')) return { ok: true, status: 200, data: [] }
    if (path.endsWith('/pulls/1'))
      return {
        ok: true,
        status: 200,
        data: { title: 'Cart', body: '', commits: 1, mergeable_state: 'clean', head: { sha: PULL.headSha }, ...pull },
      }
    return { ok: true, status: 200, data: {} }
  })
  return merges
}

describe('mergePull', () => {
  it('merges the commit the list showed', async () => {
    const merges = github()
    expect(await mergePull(PULL)).toBe('merged1')
    expect(merges).toEqual([expect.objectContaining({ sha: PULL.headSha })])
  })

  it('stops when there are new commits, or GitHub no longer allows it', async () => {
    let merges = github({ head: { sha: 'newer' } })
    await expect(mergePull(PULL)).rejects.toThrow('New commits were pushed')
    expect(merges).toEqual([])
    merges = github({ mergeable_state: 'dirty' })
    await expect(mergePull(PULL)).rejects.toThrow('It has conflicts now')
    expect(merges).toEqual([])
  })

  it('tries again when the merge before it just moved the base branch', async () => {
    vi.useFakeTimers()
    const moved = { ok: false, status: 405, data: { message: 'Base branch was modified. Review and try the merge again.' } }
    const merges = github({}, [moved, { ok: true, status: 200, data: { sha: 'merged2' } }])
    const done = mergePull(PULL)
    await vi.runAllTimersAsync()
    expect(await done).toBe('merged2')
    expect(merges).toHaveLength(2)
  })
})
