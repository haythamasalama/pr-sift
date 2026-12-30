import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PULLS_URL, SAMPLE_PR_URL, WEBSITE_URL } from '../../src/lib/links'
import { openInTab, pageKind } from '../../src/popup/pageAction'
import Popup from '../../src/popup/Popup.vue'
import { installChrome } from '../helpers/chrome'

const PR = 'https://github.com/o/r/pull/1/files'

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.spyOn(window, 'close').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
})

async function mountPopup(url?: string, stored: Record<string, unknown> = {}) {
  const fake = installChrome()
  Object.assign(fake.store, stored)
  fake.chrome.runtime.getManifest.mockReturnValue({ version: '1.11.0', action: { default_title: 'PR Sift' } })
  fake.chrome.tabs.query.mockResolvedValue([{ id: 3, url }])
  const wrapper = mount(Popup)
  await flushPromises()
  const press = async (label: string) => {
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes(label))!
      .trigger('click')
    await flushPromises()
  }
  return { ...fake, wrapper, press }
}

describe('toolbar menu', () => {
  it('leads to your pull requests when the page is not one', async () => {
    const { wrapper, press, chrome, sent } = await mountPopup('https://example.com/', { start: { fresh: true, opens: 0 } })
    expect(wrapper.findAll('button').filter((b) => b.text().includes('Your pull requests'))).toHaveLength(1)
    await wrapper.find('.menu-main').trigger('click')
    await press('Try a sample pull request')
    await press('How PR Sift works')
    expect(sent).toContainEqual({ type: 'page', page: 'welcome' })
    expect(chrome.tabs.create.mock.calls.map(([tab]) => tab.url)).toEqual([PULLS_URL, SAMPLE_PR_URL])
  })

  it('drops the sample once PR Sift was opened', async () => {
    const { wrapper } = await mountPopup(undefined, { start: { fresh: true, opens: 1 } })
    expect(wrapper.text()).not.toContain('sample')
    expect(wrapper.text()).not.toContain('How PR Sift works')
  })

  it('opens the review of the page behind it', async () => {
    const { wrapper, press, chrome } = await mountPopup(PR)
    chrome.tabs.sendMessage.mockResolvedValueOnce(true)
    expect(wrapper.find('.menu-main').text()).toBe('Review this pull request')
    await press('Review this pull request')
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(3, { type: 'open' })
    expect(chrome.tabs.reload).not.toHaveBeenCalled()
  })

  it('has a row each for what is new, the settings and the website', async () => {
    const { wrapper, press, chrome, sent } = await mountPopup()
    expect(wrapper.findAll('nav button').map((b) => b.text())).toEqual(['What’s new 1.11.0', 'Settings', 'Website'])
    await press('Website')
    await press('What’s new')
    await press('Settings')
    expect(chrome.tabs.create.mock.calls.map(([tab]) => tab.url)).toEqual([WEBSITE_URL])
    expect(sent).toContainEqual({ type: 'page', page: 'whats-new' })
    expect(sent).toContainEqual({ type: 'options', section: undefined })
  })

  it('switches the automatic opening', async () => {
    const { wrapper, press, store } = await mountPopup()
    await press('Open automatically')
    expect(store.settings).toMatchObject({ autoOpen: true })
    expect(wrapper.find('[role="switch"]').attributes('aria-checked')).toBe('true')
  })

  it('names what is new and takes you to it', async () => {
    const { press, store, sent } = await mountPopup(undefined, { newsFrom: '1.10.1' })
    await press('New: Talk to your AI')
    expect(store.newsSeen).toEqual(['ai'])
    expect(sent).toContainEqual({ type: 'options', section: 'ai' })
  })
})

describe('the page behind the menu', () => {
  it.each([
    [PR, 'pr'],
    ['https://github.com/pulls', 'list'],
    ['https://github.com/o/r/pulls', 'list'],
    ['https://github.com/o/r', null],
    ['https://gist.github.com/o/r/pull/1', null],
    ['chrome://extensions/', null],
    [undefined, null],
  ])('knows %s as %s', (url, kind) => {
    expect(pageKind(url)).toBe(kind)
  })

  it('loads a page that has no PR Sift yet again, and asks it to open', async () => {
    const { chrome } = installChrome()
    chrome.tabs.sendMessage.mockRejectedValueOnce(new Error('no receiver'))
    await openInTab({ id: 3, url: PR })
    expect(chrome.tabs.update).toHaveBeenCalledWith(3, { url: `${PR}#pr-sift` })
    expect(chrome.tabs.reload).toHaveBeenCalledWith(3)
  })
})
