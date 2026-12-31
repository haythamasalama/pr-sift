import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SettingsDialog from '../../../src/features/settings/SettingsDialog.vue'
import { installChrome } from '../../helpers/chrome'

const content = () => document.querySelector<HTMLElement>('[data-slot="dialog-content"]')
const sectionIn = (id: string) => content()?.querySelector<HTMLElement>(`[data-section="${id}"]`)

describe('SettingsDialog', () => {
  let scrolled: Element[]

  beforeEach(() => {
    installChrome()
    scrolled = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push(this)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('renders nothing while closed', async () => {
    mount(SettingsDialog, { props: { open: false }, attachTo: document.body })
    await flushPromises()
    expect(content()).toBeNull()
  })

  it('opens over the page with the settings form', async () => {
    const wrapper = mount(SettingsDialog, { props: { open: false }, attachTo: document.body })
    await wrapper.setProps({ open: true })
    await flushPromises()
    expect(content()?.getAttribute('role')).toBe('dialog')
    expect(content()?.querySelector('[data-slot="dialog-title"]')?.textContent).toBe('Settings')
    expect(sectionIn('updates')).not.toBeNull()
    expect(scrolled).toEqual([])
    wrapper.unmount()
  })

  it('scrolls to the requested section when it opens', async () => {
    const wrapper = mount(SettingsDialog, { props: { open: true, section: 'filters' }, attachTo: document.body })
    await flushPromises()
    expect(scrolled).toEqual([sectionIn('filters')])
    expect(document.activeElement).toBe(sectionIn('filters')?.querySelector('h3'))
    wrapper.unmount()
  })

  it('resets the appearance from its head, and only when there is something to reset', async () => {
    const { store } = installChrome()
    const wrapper = mount(SettingsDialog, { props: { open: true, section: 'appearance' }, attachTo: document.body })
    await flushPromises()
    const reset = () => content()!.querySelector<HTMLButtonElement>('[aria-label="Reset appearance"]')
    expect(reset()).toBeNull()
    content()!.querySelector<HTMLButtonElement>('[aria-label="Larger code size"]')!.click()
    await flushPromises()
    expect(store.settings).toMatchObject({ codeSize: 13 })
    reset()!.click()
    await flushPromises()
    expect(store.settings).toMatchObject({ codeSize: 12 })
    expect(reset()).toBeNull()
    wrapper.unmount()
  })

  it('leads to what is new, the welcome and the website under its parts', async () => {
    const { sent } = installChrome()
    const wrapper = mount(SettingsDialog, { props: { open: true }, attachTo: document.body })
    await flushPromises()
    const links = content()!.querySelector('[data-settings-links]')!
    expect([...links.children].map((l) => l.textContent!.trim())).toEqual([
      'What’s new',
      'Welcome',
      'Website',
      'Send feedback',
      'Rate PR Sift',
    ])
    links.querySelector('button')!.click()
    expect(sent).toContainEqual({ type: 'page', page: 'whats-new' })
    wrapper.unmount()
  })

  it('closes from its close button', async () => {
    const wrapper = mount(SettingsDialog, { props: { open: true }, attachTo: document.body })
    await flushPromises()
    content()!.querySelector<HTMLButtonElement>('[data-slot="dialog-close"]')!.click()
    await flushPromises()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    wrapper.unmount()
  })
})
