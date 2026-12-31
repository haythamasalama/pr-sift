import { beforeEach, describe, expect, it, vi } from 'vitest'
import { showDueWelcome, welcomeAfter } from '../../src/background/welcome'
import { WELCOME_DUE } from '../../src/features/welcome/dueWelcome'
import { installChrome } from '../helpers/chrome'

const tab = { id: 7, index: 2, windowId: 1, incognito: false } as chrome.tabs.Tab
const settled = () => new Promise((resolve) => setTimeout(resolve))

describe('the page an update has to show', () => {
  let fake: ReturnType<typeof installChrome>
  const create = vi.fn()
  beforeEach(() => {
    create.mockReset()
    fake = installChrome()
    Object.assign(fake.chrome, { tabs: { create } })
    Object.assign(fake.chrome.runtime, { getURL: (path: string) => `chrome-extension://x/${path}` })
  })

  it('is the welcome for whoever never had one, and what’s new for the rest', () => {
    expect(welcomeAfter('1.10.1', '1.12.0')[WELCOME_DUE]).toBe('welcome')
    expect(welcomeAfter('1.11.2', '1.12.0')[WELCOME_DUE]).toBe('whats-new')
  })

  it('is none when the new look is there already, or not there yet', () => {
    expect(welcomeAfter('1.12.0', '1.12.1')).toEqual({})
    expect(welcomeAfter('1.11.1', '1.11.2')).toEqual({})
    expect(welcomeAfter(undefined, '1.12.0')).toEqual({})
  })

  it('opens once, behind the pull request on screen', async () => {
    fake.store[WELCOME_DUE] = 'whats-new'
    showDueWelcome(tab)
    showDueWelcome(tab)
    await settled()
    expect(create).toHaveBeenCalledOnce()
    expect(create.mock.calls[0]![0]).toMatchObject({ url: 'chrome-extension://x/dist/whats-new.html#new', active: false, index: 3 })
  })

  it('still shows the welcome that waited since an older version', async () => {
    fake.store[WELCOME_DUE] = true
    showDueWelcome(tab)
    await settled()
    expect(create.mock.calls[0]![0].url).toBe('chrome-extension://x/dist/welcome.html#updated')
  })
})
