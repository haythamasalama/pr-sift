import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Options from '../../src/options/Options.vue'
import { SAMPLE_PR_URL } from '../../src/lib/links'
import { installChrome } from '../helpers/chrome'

type Wrapper = ReturnType<typeof mount>

const updates = (wrapper: Wrapper) => wrapper.find('[data-section="updates"]')
const button = (wrapper: Wrapper, label: string) =>
  updates(wrapper)
    .findAll('button')
    .find((b) => b.text().includes(label))

async function checkWith(answer: unknown) {
  installChrome(() => answer)
  const wrapper = mount(Options, { attachTo: document.body })
  await flushPromises()
  await button(wrapper, 'Check for updates')!.trigger('click')
  await flushPromises()
  return wrapper
}

describe('Options page', () => {
  beforeEach(() => history.replaceState(null, '', '/'))
  enableAutoUnmount(afterEach)
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shows one part of the settings at a time, with one save button for the token', async () => {
    installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    const shown = () =>
      wrapper
        .findAll('section[data-section]')
        .filter((s) => s.isVisible())
        .map((s) => s.attributes('data-section'))
    const nav = wrapper.find('nav[aria-label="Settings"]')
    expect(nav.findAll('button').map((b) => b.text())).toEqual(['General', 'Appearance', 'Filters', 'MCPBeta'])
    expect(shown()).toEqual(['general'])
    const connect = wrapper.findAll('button').filter((b) => b.text() === 'Connect')
    expect(connect).toHaveLength(1)
    expect(wrapper.find('[data-section="token"]').element.contains(connect[0]!.element)).toBe(true)

    await nav.findAll('button')[2]!.trigger('click')
    expect(shown()).toEqual(['files'])
    expect(nav.find('[aria-current]').text()).toBe('Filters')
    expect(location.hash).toBe('#files')
  })

  it('opens on the part its address asks for, also while it is open already', async () => {
    installChrome()
    location.hash = '#ai'
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    expect(updates(wrapper).isVisible()).toBe(false)
    location.hash = '#token'
    window.dispatchEvent(new Event('hashchange'))
    await flushPromises()
    expect(updates(wrapper).isVisible()).toBe(true)
    expect(wrapper.find('[data-section="general"]').isVisible()).toBe(true)
  })

  it('keeps PR Sift’s own look, and shows the picked theme in the samples', async () => {
    installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    await wrapper.find('button[aria-label="Theme"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    const mono = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find((i) => i.textContent?.includes('Mono'))!
    mono.click()
    await flushPromises()
    expect(wrapper.attributes('data-style')).toBe('prsift')
    expect(wrapper.findAll('.set-sample').map((sample) => sample.attributes('data-style'))).toEqual(['mono', 'mono'])
  })

  it('opens the Code colors menu inside the themed page, so its choices are visible', async () => {
    installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    await wrapper.find('[aria-label="Code colors"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()

    const menu = document.querySelector('[role="menu"]')
    expect(menu?.closest('.ps-root')).toBe(wrapper.element)
    expect([...menu!.querySelectorAll('[role="menuitemradio"]')].map((i) => i.textContent?.trim())).toContain('Gruvbox')
  })

  it('keeps each choice in the card it changes', async () => {
    const { store } = installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    const look = wrapper.find('[data-section="appearance"]')
    const labels = (card: string) => look.findAll(`${card} .set-row > .set-lab`).map((row) => row.text())
    expect(look.findAll('h3').map((h) => h.text())).toEqual(['Code', 'Files'])
    expect(labels('.set-card:not(.set-look)')).toEqual(['Mode', 'Theme', 'Interface size'])
    expect(labels('.set-look')).toEqual(['Colors', 'Size', 'Icons', 'Indent', 'Guide lines'])
    await look.find('[aria-label="Larger folder indent"]').trigger('click')
    await look.find('[role="switch"]').trigger('click')
    await flushPromises()
    expect(store.settings).toMatchObject({ treeIndent: 8, treeGuides: false })
  })

  it('has nothing under its parts, and what is new in the bar at the top', async () => {
    installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    expect(updates(wrapper).text()).toBe('PR Sift 1.1.0 Check for updates')
    expect(wrapper.find('aside').text()).toBe('SettingsGeneralAppearanceFiltersMCPBeta')
    expect(wrapper.find('nav[aria-label="Pages"]').text()).toContain('What’s new')
    expect(wrapper.find('nav[aria-label="Pages"] [aria-current]').attributes('aria-label')).toBe('Settings')
    expect(button(wrapper, 'Restart to update')).toBeUndefined()
  })

  it('offers a sample until a review was opened', async () => {
    const { store } = installChrome()
    store.start = { fresh: true, opens: 0 }
    const sample = (wrapper: Wrapper) => wrapper.find(`a[href="${SAMPLE_PR_URL}"]`)
    const first = mount(Options, { attachTo: document.body })
    await flushPromises()
    expect(sample(first).text()).toBe('Try a sample')
    store.start = { fresh: true, opens: 1 }
    const later = mount(Options, { attachTo: document.body })
    await flushPromises()
    expect(sample(later).exists()).toBe(false)
  })

  it.each([
    [{ status: 'no_update' }, 'Up to date'],
    [{ status: 'update_available', version: '1.2.0' }, 'Downloading 1.2.0…'],
    [{ status: 'throttled' }, 'Chrome updates it by itself within hours'],
    [{ status: 'error' }, 'Could not check for updates'],
  ])('reports %o from a check', async (answer, text) => {
    const wrapper = await checkWith(answer)
    expect(updates(wrapper).text()).toContain(text)
  })

  it('offers the Chrome extensions page when Chrome limits the check', async () => {
    const { sent } = installChrome(() => ({ status: 'throttled' }))
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    await button(wrapper, 'Check for updates')!.trigger('click')
    await flushPromises()
    expect(button(wrapper, 'Check for updates')).toBeUndefined()
    const update = button(wrapper, 'Update in Chrome')!
    expect(update.attributes('title')).toBe('Turn on Developer mode there, then press Update')
    await update.trigger('click')
    expect(sent.at(-1)).toEqual({ type: 'extensions-page' })
  })

  it('offers a restart once the update is downloaded, and restarts on click', async () => {
    const { store, sent } = installChrome()
    store.updateReady = '1.2.0'
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    expect(button(wrapper, 'Check for updates')).toBeUndefined()
    const restart = button(wrapper, 'Restart to update')!
    expect(restart.attributes('title')).toBe('PR Sift 1.2.0 is here. Reload your open GitHub tabs afterwards.')
    await restart.trigger('click')
    expect(sent).toContainEqual({ type: 'apply-update' })
  })
})
