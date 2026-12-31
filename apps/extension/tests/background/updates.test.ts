import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NEWS } from '../../src/features/news/news'
import { installChrome } from '../helpers/chrome'

// The worker is a script with no exports, so TypeScript refuses a static import of it.
const WORKER = '../../src/background/index.ts'

let fake: ReturnType<typeof installChrome>

async function startWorker() {
  fake = installChrome()
  vi.resetModules()
  await import(/* @vite-ignore */ WORKER)
  const { runtime } = fake.chrome
  return {
    message: runtime.onMessage.addListener.mock.calls[0]![0],
    updateAvailable: runtime.onUpdateAvailable.addListener.mock.calls[0]![0],
    installed: runtime.onInstalled.addListener.mock.calls[0]![0],
  }
}

const self = { id: 'test-extension' }

describe('background update handling', () => {
  let worker: Awaited<ReturnType<typeof startWorker>>

  beforeEach(async () => {
    worker = await startWorker()
  })

  it('replies to an update check with the status and the new version', async () => {
    fake.chrome.runtime.requestUpdateCheck.mockResolvedValueOnce({ status: 'update_available', version: '1.2.0' })
    const send = vi.fn()
    expect(worker.message({ type: 'update-check' }, self, send)).toBe(true)
    await flushPromises()
    expect(send).toHaveBeenCalledWith({ status: 'update_available', version: '1.2.0' })
  })

  it('replies with an error when Chrome cannot check', async () => {
    fake.chrome.runtime.requestUpdateCheck.mockRejectedValueOnce(new Error('offline'))
    const send = vi.fn()
    worker.message({ type: 'update-check' }, self, send)
    await flushPromises()
    expect(send).toHaveBeenCalledWith({ status: 'error' })
  })

  it('ignores messages from other extensions', () => {
    const send = vi.fn()
    expect(worker.message({ type: 'apply-update' }, { id: 'other' }, send)).toBeUndefined()
    expect(fake.chrome.runtime.reload).not.toHaveBeenCalled()
  })

  it('opens the Chrome extensions page', () => {
    expect(worker.message({ type: 'extensions-page' }, self, vi.fn())).toBeUndefined()
    expect(fake.chrome.tabs.create).toHaveBeenCalledWith({ url: 'chrome://extensions/' })
  })

  it('restarts to apply a downloaded update', () => {
    worker.message({ type: 'apply-update' }, self, vi.fn())
    expect(fake.chrome.runtime.reload).toHaveBeenCalledOnce()
  })

  it('remembers a downloaded update until it is installed, and the version a person came from', async () => {
    worker.updateAvailable({ version: '1.2.0' })
    expect(fake.store.updateReady).toBe('1.2.0')

    worker.installed({ reason: 'update', previousVersion: '1.0.1' })
    await flushPromises()
    expect('updateReady' in fake.store).toBe(false)
    expect(fake.store.newsFrom).toBe('1.0.1')
    expect('start' in fake.store).toBe(false)

    worker.installed({ reason: 'update', previousVersion: '1.1.0' })
    await flushPromises()
    expect(fake.store.newsFrom).toBe('1.0.1')
  })

  it('remembers a new install, with nothing marked as new', async () => {
    worker.installed({ reason: 'install' })
    await flushPromises()
    expect(fake.store).toMatchObject({ newsFrom: '1.1.0', start: { fresh: true, opens: 0 } })
  })

  it('opens the welcome once, on the install and never on an update', async () => {
    worker.installed({ reason: 'update', previousVersion: '1.0.1' })
    await flushPromises()
    expect(fake.chrome.tabs.create).not.toHaveBeenCalled()
    worker.installed({ reason: 'install' })
    expect(fake.chrome.tabs.create.mock.calls).toEqual([[{ url: 'chrome-extension://test-extension/dist/welcome.html' }]])
  })

  it('opens the welcome once for someone who comes from a version without it, behind the pull request that asks', async () => {
    fake.chrome.runtime.getManifest.mockReturnValue({ version: '1.11.2', action: { default_title: 'PR Sift' } })
    const tab = { id: 7, index: 2, windowId: 3, incognito: false }
    const ask = (from: object) => worker.message({ type: 'welcome-due' }, { ...self, tab: from }, vi.fn())
    ask(tab)
    worker.installed({ reason: 'update', previousVersion: '1.10.1' })
    await flushPromises()
    expect(fake.store.newsShown).toEqual(NEWS.map(({ id }) => id))
    ask({ ...tab, incognito: true })
    await flushPromises()
    expect(fake.chrome.tabs.create).not.toHaveBeenCalled()

    ask(tab)
    ask({ ...tab, id: 8 })
    await flushPromises()
    worker.installed({ reason: 'update', previousVersion: '1.11.0' })
    await flushPromises()
    ask(tab)
    await flushPromises()
    expect(fake.chrome.tabs.create.mock.calls).toEqual([
      [{ url: 'chrome-extension://test-extension/dist/welcome.html#updated', active: false, windowId: 3, index: 3, openerTabId: 7 }],
    ])
  })

  it('opens what is new once for someone who comes to the version with the new look, behind the pull request that asks', async () => {
    fake.chrome.runtime.getManifest.mockReturnValue({ version: '1.12.0', action: { default_title: 'PR Sift' } })
    const tab = { id: 7, index: 2, windowId: 3 }
    const ask = () => worker.message({ type: 'welcome-due' }, { ...self, tab }, vi.fn())
    worker.installed({ reason: 'update', previousVersion: '1.11.2' })
    await flushPromises()
    expect(fake.store.newsShown).toEqual(NEWS.map(({ id }) => id))
    ask()
    ask()
    await flushPromises()
    expect(fake.chrome.tabs.create.mock.calls).toEqual([
      [{ url: 'chrome-extension://test-extension/dist/whats-new.html#new', active: false, windowId: 3, index: 3, openerTabId: 7 }],
    ])
  })

  it('leaves the settings alone on an update, so only a theme someone chose stays and everyone else gets PR Sift’s own', async () => {
    fake.store.settings = { codeSize: 13 }
    worker.installed({ reason: 'update', previousVersion: '1.10.1' })
    await flushPromises()
    expect(fake.store.settings).toEqual({ codeSize: 13 })
  })

  it('opens the settings with a press on the toolbar icon', async () => {
    fake.chrome.action.onClicked.addListener.mock.calls[0]![0]({ id: 5, url: 'https://github.com/o/r/pull/1' })
    await flushPromises()
    expect(fake.chrome.runtime.openOptionsPage).toHaveBeenCalledOnce()
    expect(fake.chrome.tabs.sendMessage).not.toHaveBeenCalled()
  })

  it('opens its own pages when asked, and no other', () => {
    worker.message({ type: 'page', page: 'whats-new' }, self, vi.fn())
    worker.message({ type: 'page', page: '../evil' }, self, vi.fn())
    expect(fake.chrome.tabs.create.mock.calls).toEqual([[{ url: 'chrome-extension://test-extension/dist/whats-new.html' }]])
  })

  it('shows PR Sift right away in the GitHub tabs that were open before the install', async () => {
    fake.chrome.tabs.query.mockResolvedValueOnce([{ id: 7 }, {}])
    worker.installed({ reason: 'install' })
    await flushPromises()
    expect(fake.chrome.tabs.query).toHaveBeenCalledWith({ url: 'https://github.com/*' })
    expect(fake.chrome.scripting.executeScript.mock.calls).toEqual([[{ target: { tabId: 7 }, files: ['dist/content.js'] }]])
  })
})

describe('background highlighter', () => {
  it('injects highlight.js into the frame that asked, and allows the review to read session storage', async () => {
    const worker = await startWorker()
    expect(fake.chrome.storage.session.setAccessLevel).toHaveBeenCalledWith({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' })
    const send = vi.fn()
    expect(worker.message({ type: 'highlighter' }, { ...self, tab: { id: 4 }, frameId: 2 }, send)).toBe(true)
    await flushPromises()
    expect(fake.chrome.scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 4, frameIds: [2] },
      files: ['dist/highlighter.js'],
    })
    expect(send).toHaveBeenCalledWith({ ok: true })
  })

  it('injects the file icons the same way', async () => {
    const worker = await startWorker()
    worker.message({ type: 'icons' }, { ...self, tab: { id: 4 } }, vi.fn())
    await flushPromises()
    expect(fake.chrome.scripting.executeScript).toHaveBeenCalledWith({ target: { tabId: 4, frameIds: [0] }, files: ['dist/icons.js'] })
  })

  it('does nothing for a message that did not come from a tab', async () => {
    const worker = await startWorker()
    const send = vi.fn()
    worker.message({ type: 'highlighter' }, self, send)
    await flushPromises()
    expect(fake.chrome.scripting.executeScript).not.toHaveBeenCalled()
    expect(send).toHaveBeenCalledWith({ ok: false })
  })
})
