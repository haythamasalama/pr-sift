import { effectScope, shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RETRY_EVERY, SLOW_AFTER, useConnection, type ConnectionTarget } from '../../../src/features/review/useConnection'
import type { Problem, ProblemKind } from '../../../src/features/review/problem'

function setup(start: 'loading' | 'ready' | 'error' = 'loading', failed: ProblemKind | null = null, until?: number) {
  const status: ConnectionTarget['status'] = shallowRef(start)
  const problem = shallowRef<Problem | null>(failed && { kind: failed, detail: '', until })
  const load = vi.fn(async (_options: { quiet: boolean }) => {})
  const lostConnection = vi.fn()
  const onBack = vi.fn()
  const scope = effectScope()
  const { online, slow } = scope.run(() => useConnection({ status, problem, load, lostConnection, onBack }))!
  return { status, problem, load, lostConnection, onBack, online, slow, scope }
}

const event = (name: string) => window.dispatchEvent(new Event(name))

describe('useConnection', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('says the connection is slow only after a while, and stops once the review is there', async () => {
    const { status, slow, scope } = setup()
    await vi.advanceTimersByTimeAsync(SLOW_AFTER - 100)
    expect(slow.value).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    expect(slow.value).toBe(true)
    status.value = 'ready'
    await vi.advanceTimersByTimeAsync(0)
    expect(slow.value).toBe(false)
    scope.stop()
  })

  it('reports a dropped connection and loads again once it is back', async () => {
    const { status, problem, load, lostConnection, scope } = setup()
    event('offline')
    await vi.advanceTimersByTimeAsync(0)
    expect(lostConnection).toHaveBeenCalledOnce()
    status.value = 'error'
    problem.value = { kind: 'offline', detail: '' }
    await vi.advanceTimersByTimeAsync(RETRY_EVERY * 2)
    expect(load).not.toHaveBeenCalled()
    event('online')
    await vi.advanceTimersByTimeAsync(0)
    expect(load).toHaveBeenCalledExactlyOnceWith({ quiet: false })
    scope.stop()
  })

  it('reads the details again when the connection returns to an open review', async () => {
    const { load, onBack, scope } = setup('ready')
    event('offline')
    await vi.advanceTimersByTimeAsync(0)
    event('online')
    await vi.advanceTimersByTimeAsync(0)
    expect(onBack).toHaveBeenCalledOnce()
    expect(load).not.toHaveBeenCalled()
    scope.stop()
  })

  it('keeps trying quietly after a connection failure, one try at a time, until it is closed', async () => {
    const { load, scope } = setup('error', 'timeout')
    let finish = () => {}
    load.mockImplementation(() => new Promise<void>((resolve) => (finish = resolve)))
    await vi.advanceTimersByTimeAsync(RETRY_EVERY * 3)
    expect(load).toHaveBeenCalledExactlyOnceWith({ quiet: true })
    finish()
    await vi.advanceTimersByTimeAsync(RETRY_EVERY)
    expect(load).toHaveBeenCalledTimes(2)
    finish()
    scope.stop()
    await vi.advanceTimersByTimeAsync(RETRY_EVERY * 2)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('does not repeat a load that GitHub answered with an error', async () => {
    const { load, scope } = setup('error', 'token')
    await vi.advanceTimersByTimeAsync(RETRY_EVERY * 2)
    expect(load).not.toHaveBeenCalled()
    scope.stop()
  })

  it('waits as long as GitHub asked before it tries again', async () => {
    const { load, scope } = setup('error', 'limit', Date.now() + RETRY_EVERY * 3 - 1)
    await vi.advanceTimersByTimeAsync(RETRY_EVERY * 2)
    expect(load).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(RETRY_EVERY)
    expect(load).toHaveBeenCalledExactlyOnceWith({ quiet: true })
    scope.stop()
  })
})
