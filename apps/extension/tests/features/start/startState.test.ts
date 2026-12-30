import { flushPromises } from '@vue/test-utils'
import { effectScope } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import { countOpen, FRESH_START, hideStart, tickSteps } from '../../../src/features/start/startState'
import { useStart } from '../../../src/features/start/useStart'
import { installChrome } from '../../helpers/chrome'

let store: Record<string, unknown>

beforeEach(() => {
  store = installChrome().store
})

describe('the first press', () => {
  it('keeps every change when several arrive together', async () => {
    store.start = FRESH_START
    await Promise.all([countOpen(), hideStart(), countOpen()])
    expect(store.start).toEqual({ fresh: true, opens: 2, hidden: true })
  })

  it('ticks a step once, and writes nothing when it was ticked before', async () => {
    store.start = { ...FRESH_START, opens: 1 }
    await tickSteps(['type'])
    await tickSteps(['type', 'note'])
    expect(store.start).toMatchObject({ opens: 1, done: ['type', 'note'] })
    const before = store.start
    await tickSteps(['note'])
    expect(store.start).toBe(before)
  })

  it.each([
    ['a new user', FRESH_START, true],
    ['someone who used PR Sift before', { opens: 3 }, false],
    ['someone who closed the card', { ...FRESH_START, hidden: true }, false],
    ['someone who pressed the button', { ...FRESH_START, opens: 1 }, false],
    ['someone whose state was never saved', undefined, false],
  ])('shows %s the way: %s %s', async (_who, state, guided) => {
    if (state) store.start = state
    const scope = effectScope()
    const start = scope.run(() => useStart())!
    await flushPromises()
    expect(start.guided.value).toBe(guided)
    scope.stop()
  })
})
