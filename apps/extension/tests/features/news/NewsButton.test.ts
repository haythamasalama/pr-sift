import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NewsButton from '../../../src/features/news/NewsButton.vue'
import { settingsOpenerKey } from '../../../src/features/settings/useSettingsOpener'
import { installChrome } from '../../helpers/chrome'
import { seenAllBut } from '../../helpers/news'

afterEach(() => {
  document.body.innerHTML = ''
})
// Hooks run last to first, so the button leaves before the page is emptied.
enableAutoUnmount(afterEach)

const inPage = (label: string) => [...document.body.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)

const dot = (wrapper: VueWrapper) => wrapper.find('[data-news-dot]')

async function mountButton(stored: Record<string, unknown> = {}, props: { narrow?: boolean } = {}) {
  const fake = installChrome()
  Object.assign(fake.store, stored)
  fake.chrome.runtime.getManifest.mockReturnValue({ version: '1.11.0', action: { default_title: 'PR Sift' } })
  const openSettings = vi.fn()
  const wrapper = mount(NewsButton, {
    props,
    attachTo: document.body,
    global: { provide: { [settingsOpenerKey as symbol]: openSettings } },
  })
  await flushPromises()
  return { wrapper, store: fake.store, sent: fake.sent, openSettings }
}

describe('NewsButton', () => {
  it('always shows the version and leads to what every version brought', async () => {
    const { wrapper, sent } = await mountButton({ newsFrom: '1.11.0' })
    expect(wrapper.text()).toBe('What’s new1.11.0')
    expect(dot(wrapper).exists()).toBe(false)
    await wrapper.find('[data-news-button]').trigger('click')
    expect(sent).toContainEqual({ type: 'page', page: 'whats-new' })
  })

  it('keeps the version where there is no room for words', async () => {
    const { wrapper } = await mountButton({ newsFrom: '1.11.0' }, { narrow: true })
    expect(wrapper.text()).toBe('1.11.0')
  })

  it('has a dot for every new version, also one that only fixes things, until it is opened', async () => {
    const { wrapper, store } = await mountButton({ newsFrom: '1.9.0', newsVersion: '1.10.1', newsSeen: seenAllBut() })
    expect(dot(wrapper).exists()).toBe(true)
    await wrapper.find('[data-news-button]').trigger('click')
    await flushPromises()
    expect(store.newsVersion).toBe('1.11.0')
    wrapper.unmount()

    const later = await mountButton(store)
    expect(dot(later.wrapper).exists()).toBe(false)
    expect(later.wrapper.text()).toBe('What’s new1.11.0')
  })

  it('explains an update by itself once, and stays marked until it is read', async () => {
    const { store } = await mountButton({ newsFrom: '1.10.1', newsSeen: seenAllBut('ai') })
    expect(inPage('Set it up')).toBeDefined()
    expect(store.newsShown).toEqual(['ai'])
    expect(store.newsSeen).toEqual(seenAllBut('ai'))

    const later = await mountButton({ newsFrom: '1.10.1', newsSeen: seenAllBut('ai'), newsShown: ['ai'] })
    expect(dot(later.wrapper).exists()).toBe(true)
    expect(later.wrapper.find('[data-news-button]').attributes('aria-expanded')).toBe('false')
  })

  it('counts as read once it was opened and closed on purpose', async () => {
    const { wrapper, store } = await mountButton({ newsFrom: '1.10.1', newsSeen: [], newsShown: ['ai'] })
    await wrapper.find('[data-news-button]').trigger('click')
    await wrapper.find('[data-news-button]').trigger('click')
    await flushPromises()
    expect(store.newsSeen).toEqual(['ai'])
    wrapper.unmount()
    expect(dot((await mountButton(store)).wrapper).exists()).toBe(false)
  })

  it('leads to where to try it, or to the whole list', async () => {
    const first = await mountButton({ newsFrom: '1.10.1', newsSeen: seenAllBut('ai') })
    inPage('Set it up')!.click()
    await flushPromises()
    expect(first.openSettings).toHaveBeenCalledWith('ai')
    expect(first.store.newsSeen).toContain('ai')
    first.wrapper.unmount()

    const second = await mountButton({ newsFrom: '1.9.0', newsSeen: seenAllBut('pulls', 'ai') })
    expect(document.body.querySelectorAll('article')).toHaveLength(2)
    inPage('Read everything that’s new')!.click()
    await flushPromises()
    expect(second.sent).toContainEqual({ type: 'page', page: 'whats-new' })
    expect(second.store.newsSeen).toEqual(expect.arrayContaining(['pulls', 'ai']))
  })
})
