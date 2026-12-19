import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mergeReadiness, type MergeReadiness } from '@pr-sift/core'
import { PR } from '@pr-sift/core/testing'
import { isSettled, MAX_POLLS, POLL_DELAYS, pollMergeState } from '../../../src/features/review/mergeState'
import { installChrome } from '../../helpers/chrome'

function github(states: string[]) {
  let i = 0
  return installChrome(() => {
    const state = states[Math.min(i++, states.length - 1)]
    return { ok: true, status: 200, data: { mergeable_state: state, head: { sha: `sha${i}` } } }
  })
}

const hidden = (value: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value })
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  hidden(false)
})

describe('isSettled', () => {
  it('keeps asking only while GitHub can still change the state by itself', () => {
    expect(['ready', 'conflicts', 'draft'].every((r) => isSettled(r as MergeReadiness))).toBe(true)
    expect(['unknown', 'blocked', 'checks', 'behind'].some((r) => isSettled(r as MergeReadiness))).toBe(false)
  })
})

describe('pollMergeState', () => {
  it('asks again quickly until GitHub says the pull request is ready, then stops', async () => {
    const { sent } = github(['blocked', 'unknown', 'clean'])
    let readiness: MergeReadiness = 'blocked'
    const seen: string[] = []
    const poll = pollMergeState(
      PR,
      () => readiness,
      (s) => {
        readiness = s.readiness
        seen.push(s.mergeableState!)
      },
    )
    poll.kick()

    await vi.advanceTimersByTimeAsync(POLL_DELAYS[0]!)
    await vi.advanceTimersByTimeAsync(POLL_DELAYS[1]!)
    await vi.advanceTimersByTimeAsync(POLL_DELAYS[2]!)
    expect(seen).toEqual(['blocked', 'unknown', 'clean'])

    await vi.advanceTimersByTimeAsync(60_000)
    expect(sent).toHaveLength(3)
    poll.stop()
  })

  it('pauses in a hidden tab and starts again quickly when it is back', async () => {
    const { sent } = github(['blocked'])
    const poll = pollMergeState(
      PR,
      () => 'blocked',
      () => {},
    )
    poll.kick()
    hidden(true)
    await vi.advanceTimersByTimeAsync(120_000)
    expect(sent).toHaveLength(0)

    hidden(false)
    await vi.advanceTimersByTimeAsync(POLL_DELAYS[0]!)
    expect(sent).toHaveLength(1)
    poll.stop()
  })

  it('gives up on a pull request that keeps waiting for a person', async () => {
    const { sent } = github(['blocked'])
    const poll = pollMergeState(
      PR,
      () => mergeReadiness('blocked'),
      () => {},
    )
    poll.kick()
    await vi.advanceTimersByTimeAsync(60 * 60_000)
    expect(sent).toHaveLength(MAX_POLLS)
    poll.stop()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(sent).toHaveLength(MAX_POLLS)
  })

  it('asks at once on demand and does nothing after stop', async () => {
    const { sent } = github(['clean'])
    const poll = pollMergeState(
      PR,
      () => 'blocked',
      () => {},
    )
    await poll.now()
    expect(sent).toHaveLength(1)
    poll.stop()
    await poll.now()
    expect(sent).toHaveLength(1)
  })
})
