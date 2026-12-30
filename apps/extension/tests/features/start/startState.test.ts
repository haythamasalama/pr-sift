import { flushPromises } from '@vue/test-utils'
import { effectScope, shallowRef } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import { countOpen, FRESH_START, hideStart, restartStart, tickSteps } from '../../../src/features/start/startState'
import { useStart } from '../../../src/features/start/useStart'
import { useStepTicks } from '../../../src/features/start/useStepTicks'
import { installChrome } from '../../helpers/chrome'

let store: Record<string, unknown>

beforeEach(() => {
  store = installChrome().store
})

describe('first steps', () => {
  it('keeps every change when several arrive together', async () => {
    store.start = FRESH_START
    await Promise.all([countOpen(), tickSteps(['open']), tickSteps(['open', 'filter']), countOpen()])
    expect(store.start).toEqual({ fresh: true, opens: 2, done: ['open', 'filter'] })
  })

  it('writes nothing when a step was already done', async () => {
    store.start = { opens: 1, done: ['open'] }
    await tickSteps(['open'])
    expect(chrome.storage.local.set).not.toHaveBeenCalled()
  })

  it('hides on request and starts over from About', async () => {
    store.start = { ...FRESH_START, opens: 4, done: ['open'] }
    await hideStart()
    expect(store.start).toMatchObject({ hidden: true })
    await restartStart()
    expect(store.start).toEqual(FRESH_START)
  })

  it.each([
    ['a new user', FRESH_START, true],
    ['someone who used PR Sift before the first steps existed', { opens: 3, done: [] }, false],
    ['someone who hid them', { ...FRESH_START, hidden: true }, false],
    ['someone who did them all', { ...FRESH_START, done: ['open', 'filter', 'folder', 'github', 'colors', 'note', 'ai'] }, false],
  ])('teaches %s: %s %s', async (_who, state, learning) => {
    store.start = state
    const scope = effectScope()
    const start = scope.run(() => useStart())!
    await flushPromises()
    expect(start.learning.value).toBe(learning)
    scope.stop()
  })

  it('ticks what is already set up, and only while the steps are shown', async () => {
    Object.assign(store, {
      start: FRESH_START,
      token: 'x',
      settings: { hiddenTypes: ['folder:docs'], themeStyle: 'mono', assistantAccess: true },
    })
    const active = shallowRef(false)
    const scope = effectScope()
    scope.run(() => useStepTicks(active))
    await flushPromises()
    expect(store.start).toEqual(FRESH_START)
    active.value = true
    await flushPromises()
    await tickSteps([])
    expect([...(store.start as { done: string[] }).done].sort()).toEqual(['ai', 'colors', 'folder', 'github'])
    scope.stop()
  })
})
