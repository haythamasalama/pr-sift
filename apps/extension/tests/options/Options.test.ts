import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CODE_THEMES, THEME_STYLES } from '../../src/features/appearance/useAppearance'
import Options from '../../src/options/Options.vue'
import { FEEDBACK_URL, WEBSITE_URL } from '../../src/lib/links'
import { REVIEWS_URL } from '../../src/lib/updates'
import { installChrome } from '../helpers/chrome'

type Wrapper = ReturnType<typeof mount>

const about = (wrapper: Wrapper) => wrapper.find('[data-section="about"]')
const button = (wrapper: Wrapper, label: string) =>
  about(wrapper)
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
    expect(nav.findAll('button').map((b) => b.text())).toEqual(['General', 'Appearance', 'Filters', 'MCPBeta', 'About'])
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
    location.hash = '#about'
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    expect(about(wrapper).isVisible()).toBe(true)
    location.hash = '#token'
    window.dispatchEvent(new Event('hashchange'))
    await flushPromises()
    expect(about(wrapper).isVisible()).toBe(false)
    expect(wrapper.find('[data-section="general"]').isVisible()).toBe(true)
  })

  it('keeps PR Sift’s own look, and shows the picked theme in the preview', async () => {
    installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    await wrapper
      .find('[role="radiogroup"][aria-label="Theme"]')
      .findAll('[role="radio"]')
      .find((choice) => choice.text().includes('Mono'))!
      .trigger('click')
    expect(wrapper.attributes('data-style')).toBe('prsift')
    expect(wrapper.find('.settings-window .ps-root').attributes('data-style')).toBe('mono')
    expect(wrapper.find('.settings-window').attributes('aria-label')).toBe('A review in the mono theme')
  })

  it('shows every theme and code colour at once, then the sizes in a part of their own', async () => {
    const { store } = installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    const appearance = wrapper.find('[data-section="appearance"]')
    expect(appearance.findAll('h3').map((h) => h.text())).toEqual(['Theme', 'Code colors', 'Size'])
    const choices = (label: string) => appearance.find(`[role="radiogroup"][aria-label="${label}"]`)
    expect(
      choices('Theme')
        .findAll('[role="radio"] > :last-child')
        .map((t) => t.text()),
    ).toEqual(THEME_STYLES.map((t) => t.label))
    expect(choices('Code colors').findAll('[role="radio"]')).toHaveLength(CODE_THEMES.length)
    const size = appearance.find('[data-section="size"]')
    expect(size.findAll(':is([data-slot="field-label"], [data-slot="field-title"])').map((r) => r.text())).toEqual([
      'Interface size',
      'Code size',
      'Folder indent',
      'Guide lines',
    ])

    // The arrow keys move the choice, as in any group of radios.
    await choices('Code colors').trigger('keydown', { key: 'ArrowDown' })
    await flushPromises()
    expect(store.settings).toMatchObject({ codeTheme: CODE_THEMES[1]!.value })
    expect(document.activeElement?.textContent).toContain(CODE_THEMES[1]!.label)

    await size.find('[aria-label="Larger folder indent"]').trigger('click')
    await size.find('[role="switch"]').trigger('click')
    await flushPromises()
    expect(store.settings).toMatchObject({ treeIndent: 8, treeGuides: false })
  })

  it('keeps a few quiet links in About, and what is new in the bar at the top', async () => {
    const { sent } = installChrome()
    const wrapper = mount(Options, { attachTo: document.body })
    await flushPromises()
    const card = about(wrapper)
    expect(card.text()).toContain('Version 1.1.0')
    expect(card.text()).toContain('Chrome updates it on its own.')
    expect(card.findAll('a').map((a) => a.attributes('href'))).toEqual([FEEDBACK_URL, WEBSITE_URL, REVIEWS_URL])
    expect(wrapper.find('nav[aria-label="Settings"]').findAll('a')).toHaveLength(0)
    expect(wrapper.find('nav[aria-label="Pages"] [aria-current]').attributes('aria-label')).toBe('Settings')
    await button(wrapper, 'See the welcome again')!.trigger('click')
    expect(sent.filter((m) => m.type === 'page').map((m) => m.page)).toEqual(['welcome'])
    expect(button(wrapper, 'Restart to update')).toBeUndefined()
  })

  it.each([
    [{ status: 'no_update' }, 'You have the latest version'],
    [{ status: 'update_available', version: '1.2.0' }, 'Downloading 1.2.0…'],
    [{ status: 'throttled' }, 'Chrome limits this check. It updates PR Sift on its own within a few hours.'],
    [{ status: 'error' }, 'Could not check for updates'],
  ])('reports %o from a check', async (answer, text) => {
    const wrapper = await checkWith(answer)
    expect(about(wrapper).text()).toContain(text)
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
    expect(about(wrapper).text()).toContain('Update ready')
    expect(about(wrapper).text()).toContain('Reload open GitHub tabs afterwards.')
    expect(button(wrapper, 'Check for updates')).toBeUndefined()
    await button(wrapper, 'Restart to update to 1.2.0')!.trigger('click')
    expect(sent).toContainEqual({ type: 'apply-update' })
  })
})
