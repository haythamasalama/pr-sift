import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { askForDueWelcome, WELCOME_DUE } from '../../../src/features/welcome/dueWelcome'
import { installChrome } from '../../helpers/chrome'

afterEach(() => vi.restoreAllMocks())

describe('the welcome that waits after an update', () => {
  it('is asked for only while it waits', async () => {
    const { store, sent } = installChrome()
    await askForDueWelcome()
    expect(sent).toEqual([])
    store[WELCOME_DUE] = true
    await askForDueWelcome()
    expect(sent).toEqual([{ type: 'welcome-due' }])
  })

  it('waits until a tab that loaded behind is looked at', async () => {
    const { store, sent } = installChrome()
    store[WELCOME_DUE] = true
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await askForDueWelcome()
    expect(sent).toEqual([])
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    expect(sent).toEqual([{ type: 'welcome-due' }])
  })
})
