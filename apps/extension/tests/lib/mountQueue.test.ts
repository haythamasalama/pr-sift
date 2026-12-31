import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountWhenIdle } from '../../src/lib/mountQueue'

describe('mountWhenIdle', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lets each card be built before it asks for the next, and stops for the browser when its moment is over', async () => {
    const moments: (() => void)[] = []
    vi.stubGlobal('requestIdleCallback', (task: () => void) => moments.push(task))
    vi.stubGlobal('cancelIdleCallback', () => {})
    let clock = 0
    vi.spyOn(performance, 'now').mockImplementation(() => clock)
    const built: number[] = []
    // Asking costs nothing. Building the card, which Vue does after, takes seven milliseconds.
    for (let card = 0; card < 5; card++) mountWhenIdle(() => void nextTick(() => ((clock += 7), built.push(card))))
    expect(built).toEqual([])
    moments.shift()!()
    await flushPromises()
    expect(built).toEqual([0, 1])
    moments.shift()!()
    await flushPromises()
    expect(built).toEqual([0, 1, 2, 3])
    moments.shift()!()
    await flushPromises()
    expect(built).toEqual([0, 1, 2, 3, 4])
    expect(moments).toEqual([])
  })
})
