import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FRESH_START, STEP_IDS, tickSteps } from '../../../src/features/start/startState'
import StartControls from '../../../src/features/start/StartControls.vue'
import { settingsOpenerKey } from '../../../src/features/settings/useSettingsOpener'
import { installChrome } from '../../helpers/chrome'
import { seenAllBut } from '../../helpers/news'

afterEach(() => {
  document.body.innerHTML = ''
})
// Hooks run last to first, so the controls leave before the page is emptied.
enableAutoUnmount(afterEach)

const inPage = (selector: string) => document.body.querySelector<HTMLElement>(selector)

async function mountControls(stored: Record<string, unknown> = {}) {
  const fake = installChrome()
  Object.assign(fake.store, stored)
  fake.chrome.runtime.getManifest.mockReturnValue({ version: '1.11.0', action: { default_title: 'PR Sift' } })
  const openSettings = vi.fn()
  const Page = defineComponent(() => () => h('div', [h(StartControls), h('button', { 'data-guide': 'type' }, '.ts')]))
  const wrapper = mount(Page, { attachTo: document.body, global: { provide: { [settingsOpenerKey as symbol]: openSettings } } })
  await flushPromises()
  // Chrome tells every page about a change; the fake store does not.
  const announce = async (key: string) => {
    for (const [listener] of vi.mocked(chrome.storage.onChanged.addListener).mock.calls)
      listener({ [key]: { newValue: fake.store[key] } }, 'local')
    await flushPromises()
  }
  const open = async (selector: string) => {
    await wrapper.find(selector).trigger('click')
    await flushPromises()
  }
  return { wrapper, store: fake.store, openSettings, announce, open }
}

describe('StartControls', () => {
  it('keeps the way to an AI in the header by name, and nothing else once PR Sift is known', async () => {
    const { wrapper, openSettings } = await mountControls()
    expect(
      wrapper
        .findAllComponents(StartControls)[0]!
        .findAll('button')
        .map((b) => b.text()),
    ).toEqual(['MCP'])
    await wrapper.find('button').trigger('click')
    expect(openSettings).toHaveBeenCalledWith('ai')
  })

  it('lists the first steps for a new user and sends the ones in settings there', async () => {
    const { wrapper, openSettings, open } = await mountControls({ start: { ...FRESH_START, done: ['open'] } })
    expect(wrapper.find('[data-start-button]').attributes('aria-label')).toBe('Get started, 1 of 7 done')
    await open('[data-start-button]')
    expect([...document.body.querySelectorAll('[data-step]')].map((el) => el.getAttribute('data-step'))).toEqual([...STEP_IDS])
    inPage('[data-step="github"]')!.click()
    await flushPromises()
    expect(openSettings).toHaveBeenCalledWith('token')
  })

  it('points at the place to press, and lets go once it is done', async () => {
    const { store, open, announce } = await mountControls({ start: FRESH_START })
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 40, 20))
    await open('[data-start-button]')
    inPage('[data-step="filter"]')!.click()
    await flushPromises()
    expect(inPage('[data-guide="type"]')!.hasAttribute('data-guided')).toBe(true)
    expect(inPage('[data-guide-card]')!.textContent).toContain('Click a type to see only its files')

    await tickSteps(['filter'])
    expect(store.start).toMatchObject({ done: ['filter'] })
    await announce('start')
    expect(inPage('[data-guide="type"]')!.hasAttribute('data-guided')).toBe(false)
    vi.restoreAllMocks()
  })

  it('leaves for good when hidden', async () => {
    const { wrapper, store, open, announce } = await mountControls({ start: FRESH_START })
    await open('[data-start-button]')
    ;[...document.body.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Hide')!.click()
    await flushPromises()
    expect(store.start).toMatchObject({ hidden: true })
    await announce('start')
    expect(wrapper.find('[data-start-button]').exists()).toBe(false)
  })

  it('names what an update brought, explains it on a press, and is gone after that', async () => {
    const { wrapper, store, openSettings, open, announce } = await mountControls({ newsFrom: '1.10.1', newsSeen: seenAllBut('ai') })
    expect(wrapper.find('[data-news-button]').text()).toBe('New: Talk to your AI')
    await open('[data-news-button]')
    ;[...document.body.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Set it up')!.click()
    await flushPromises()
    expect(openSettings).toHaveBeenCalledWith('ai')
    expect(store.newsSeen).toEqual([...seenAllBut('ai'), 'ai'])
    await announce('newsSeen')
    expect(wrapper.find('[data-news-button]').exists()).toBe(false)
  })

  it('says how many things are new when several are', async () => {
    const { wrapper } = await mountControls({ newsFrom: '1.9.0', newsSeen: seenAllBut('pulls', 'ai') })
    expect(wrapper.find('[data-news-button]').text()).toBe('2 new')
  })
})
