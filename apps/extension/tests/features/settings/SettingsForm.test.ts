import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SettingsForm from '../../../src/features/settings/SettingsForm.vue'
import ThemeSelect from '../../../src/features/settings/ThemeSelect.vue'
import type { SettingsSectionId, SettingsTab } from '../../../src/features/settings/sections'
import { SAVE_DELAY } from '../../../src/features/settings/useDraft'
import type { PrFile, Settings } from '../../../src/lib/types'
import { file } from '@pr-sift/core/testing'
import { installChrome } from '../../helpers/chrome'

type Wrapper = VueWrapper<InstanceType<typeof SettingsForm>>
type Responder = Parameters<typeof installChrome>[0]

let store: Record<string, unknown>

async function mountForm(
  stored: Record<string, unknown> = {},
  props: { section?: SettingsSectionId; files?: PrFile[]; layout?: 'tabs' | 'page'; tab?: SettingsTab } = {},
  responder?: Responder,
) {
  store = installChrome(responder).store
  Object.assign(store, stored)
  const wrapper = mount(SettingsForm, { props, attachTo: document.body }) as Wrapper
  await flushPromises()
  return wrapper
}

const saved = () => (store.settings ?? {}) as Partial<Settings>
const section = (wrapper: Wrapper, id: string) => wrapper.find(`[data-section="${id}"]`)
const buttonIn = (wrapper: Wrapper, id: string, label: string) =>
  section(wrapper, id)
    .findAll('button')
    .find((b) => b.text().includes(label) || b.attributes('aria-label') === label)

/** The chip of a saved filter. A press opens it below the chips. */
const chip = (wrapper: Wrapper, name: string) =>
  section(wrapper, 'filters')
    .findAll('[data-filter]')
    .find((c) => c.find('[data-name]').text() === name)!
const editor = (wrapper: Wrapper) => wrapper.find('[data-filter-editor]')

async function addPath(wrapper: Wrapper, label: string, value: string) {
  const input = wrapper.find(`input[aria-label="${label}"]`)
  await input.setValue(value)
  await input.trigger('keydown', { key: 'Enter' })
  await flushPromises()
}

/** Menus open on a key, and hold their choices in the page. */
async function pickFrom(button: { trigger: (event: string, options?: object) => Promise<void> }, item: string) {
  await button.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  const found = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (i) => i.textContent?.trim() === item || i.getAttribute('aria-label') === item,
  )
  found?.click()
  await flushPromises()
  return Boolean(found)
}

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})
// Hooks run last first: what is mounted goes before the page is emptied.
enableAutoUnmount(afterEach)

describe('SettingsForm', () => {
  it('shows one tab at a time, starting with the general settings', async () => {
    const wrapper = await mountForm()
    const visible = () =>
      wrapper
        .findAll('section[data-section]')
        .filter((s) => s.isVisible())
        .map((s) => s.attributes('data-section'))
    expect(visible()).toEqual(['general'])
    await wrapper.setProps({ tab: 'files' })
    expect(visible()).toEqual(['files'])
    expect(wrapper.find('[data-slot="card"]').exists()).toBe(false)
  })

  it('leaves out what the review itself already lets you change', async () => {
    const wrapper = await mountForm()
    for (const id of ['#settings-review-mode', '#settings-diff-split', '#settings-merge-rebase', '#settings-show-resolved'])
      expect(wrapper.find(id).exists()).toBe(false)
  })

  it('saves switches, choices and checkboxes as soon as they change', async () => {
    const wrapper = await mountForm()
    await wrapper.find('#settings-auto-open').trigger('click')
    await wrapper.find('#settings-tree-guides').trigger('click')
    await wrapper.find('#settings-status-removed').trigger('click')
    await flushPromises()
    expect(saved()).toMatchObject({ autoOpen: true, treeGuides: false, hideStatuses: ['removed'] })
  })

  it('picks the mode from a segmented control', async () => {
    const wrapper = await mountForm()
    expect(
      section(wrapper, 'appearance')
        .find('[aria-label="Mode"]')
        .findAll('button')
        .map((b) => b.text()),
    ).toEqual(['System', 'Light', 'Dark'])
    await wrapper.find('#settings-theme-dark').trigger('click')
    await flushPromises()
    expect(saved().theme).toBe('dark')
  })

  it('picks a theme from the theme menu', async () => {
    const wrapper = await mountForm()
    wrapper.findComponent(ThemeSelect).vm.$emit('update:modelValue', 'mono')
    await flushPromises()
    expect(saved().themeStyle).toBe('mono')
  })

  it('picks the file icons, and resets them with the rest of the look', async () => {
    const wrapper = await mountForm({}, { layout: 'page' })
    expect(
      section(wrapper, 'file-icons')
        .findAll('button')
        .map((b) => b.text()),
    ).toEqual(['Soft', 'Material', 'Plain'])
    await wrapper.find('#settings-file-icons-material').trigger('click')
    await flushPromises()
    expect(saved().fileIcons).toBe('material')
    await wrapper.find('[aria-label="Reset appearance"]').trigger('click')
    await flushPromises()
    expect(saved().fileIcons).toBe('soft')
  })

  it('steps sizes with minus and plus, and stops at the ends', async () => {
    const wrapper = await mountForm()
    await wrapper.find('[aria-label="Smaller code size"]').trigger('click')
    await flushPromises()
    expect(saved().codeSize).toBe(11)
    expect(wrapper.find('[aria-label="Smaller code size"]').attributes('disabled')).toBeDefined()
    await wrapper.find('[aria-label="Larger folder indent"]').trigger('click')
    await flushPromises()
    expect(saved().treeIndent).toBe(8)
  })

  it('adds and removes hidden paths and co-authors as chips', async () => {
    const wrapper = await mountForm({ settings: { hide: ['**/*.lock'], removedCoAuthors: ['claude'] } })
    await addPath(wrapper, 'Add a path to hide', 'vendor/**')
    expect(saved().hide).toEqual(['**/*.lock', 'vendor/**'])
    await wrapper.find('button[aria-label="Remove **/*.lock"]').trigger('click')
    await flushPromises()
    expect(saved().hide).toEqual(['vendor/**'])
    await buttonIn(wrapper, 'merging', 'Edit list')!.trigger('click')
    await flushPromises()
    await addPath(wrapper, 'Add a name or email', 'bot@example.com')
    expect(saved().removedCoAuthors).toEqual(['claude', 'bot@example.com'])
  })

  it('turns AI co-authors off with one switch, with the list closed below it', async () => {
    const wrapper = await mountForm()
    expect(buttonIn(wrapper, 'merging', 'Edit list')!.text()).toBe('Edit list 11')
    const listInput = () => wrapper.find('input[aria-label="Add a name or email"]')
    expect(listInput().exists()).toBe(false)
    await buttonIn(wrapper, 'merging', 'Edit list')!.trigger('click')
    await flushPromises()
    expect(listInput().exists()).toBe(true)
    await wrapper.find('#settings-leave-out').trigger('click')
    await flushPromises()
    expect(saved().leaveOutCoAuthors).toBe(false)
    expect(section(wrapper, 'merging').text()).not.toContain('Edit list')
  })

  it('counts what the rules hide and what each saved filter matches in this pull request', async () => {
    const files = [file('composer.lock'), file('src/A.php'), file('src/B.php', { status: 'removed' }), file('web/app.ts')]
    const wrapper = await mountForm(
      { settings: { hide: ['**/*.lock'], hideStatuses: ['removed'], presets: [{ name: 'PHP', include: ['**/*.php'] }] } },
      { files },
    )
    expect(section(wrapper, 'hidden').text()).toContain('Hides 2 files here')
    expect(chip(wrapper, 'PHP').text()).toBe('PHP2')
  })

  it('says nothing of a count where there is no pull request', async () => {
    const wrapper = await mountForm({ settings: { presets: [{ name: 'PHP', include: ['**/*.php'] }] } }, { layout: 'page' })
    expect(section(wrapper, 'hidden').text()).not.toContain('Hides')
    expect(chip(wrapper, 'PHP').text()).toBe('PHP')
  })

  it('takes a copied list of paths as a chip a line', async () => {
    const wrapper = await mountForm({ settings: { hide: ['**/*.lock'] } })
    const input = wrapper.find('input[aria-label="Add a path to hide"]')
    const event = new Event('paste', { cancelable: true })
    Object.assign(event, { clipboardData: { getData: () => 'vendor/**\n**/*.lock\n\n dist/** ' } })
    input.element.dispatchEvent(event)
    await flushPromises()
    expect(event.defaultPrevented).toBe(true)
    expect(saved().hide).toEqual(['**/*.lock', 'vendor/**', 'dist/**'])
  })

  it('previews the folder indentation in a small tree', async () => {
    const wrapper = await mountForm({ settings: { treeIndent: 14, treeGuides: false } })
    const tree = section(wrapper, 'tree').find('.set-tree')
    expect((tree.element as HTMLElement).style.getPropertyValue('--in')).toBe('14px')
    expect(tree.attributes('data-guides')).toBe('false')
  })

  it('resets every setting only after a second yes, and says what stays', async () => {
    const wrapper = await mountForm({ settings: { autoOpen: true, hide: [] } })
    const press = async (label: string) => {
      await section(wrapper, 'general')
        .findAll('button')
        .find((b) => b.text() === label)!
        .trigger('click')
      await flushPromises()
    }
    await press('Reset')
    expect(section(wrapper, 'general').text()).toContain('Your token, notes and viewed files stay.')
    expect((document.activeElement as HTMLElement).textContent?.trim()).toBe('Cancel')
    await press('Cancel')
    expect(section(wrapper, 'general').text()).not.toContain('Your token, notes')
    expect('settings' in store).toBe(true)

    await press('Reset')
    await press('Reset')
    expect('settings' in store).toBe(false)
    expect(section(wrapper, 'general').text()).toContain('Done')
    expect(wrapper.find('#settings-auto-open').attributes('data-state')).toBe('unchecked')
  })

  it('leaves everything as it is when the file is no backup, and keeps saying so', async () => {
    const wrapper = await mountForm({ settings: { autoOpen: true } })
    const picker = wrapper.find('input[type="file"]')
    Object.defineProperty(picker.element, 'files', { value: [new File(['{"a":1}'], 'other.json')] })
    await picker.trigger('change')
    await vi.waitFor(() => expect(section(wrapper, 'general').text()).toContain('Not a PR Sift backup. Nothing changed.'))
    expect(saved().autoOpen).toBe(true)
  })
})

describe('SettingsForm connection', () => {
  const github: Responder = (message) =>
    message.path === '/user'
      ? { ok: true, status: 200, data: { login: 'sam', avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4' } }
      : { ok: false, status: 404, data: {} }

  it('connects with a trimmed token and says who you are', async () => {
    const wrapper = await mountForm({}, { layout: 'page' }, github)
    await wrapper.find('#settings-token').setValue('  github_pat_abc  ')
    expect('token' in store).toBe(false)
    await buttonIn(wrapper, 'token', 'Connect')!.trigger('click')
    await flushPromises()
    expect(store.token).toBe('github_pat_abc')
    expect(section(wrapper, 'token').text()).toContain('@sam')
    expect(wrapper.find('#settings-token').exists()).toBe(false)
  })

  it('says that the token expired, and offers a new one', async () => {
    const wrapper = await mountForm({ token: 'github_pat_old' }, {}, () => ({
      ok: false,
      status: 401,
      data: { message: 'Bad credentials' },
    }))
    expect(section(wrapper, 'token').text()).toContain('Your token expired')
    expect(buttonIn(wrapper, 'token', 'Add a new one')).toBeDefined()
  })

  it('keeps the token when GitHub does not answer', async () => {
    const wrapper = await mountForm({ token: 'github_pat_old' }, {}, () => ({ ok: false, status: 502, data: {} }))
    expect(section(wrapper, 'token').text()).toContain('Could not check your token')
    expect(buttonIn(wrapper, 'token', 'Manage')).toBeDefined()
    expect(store.token).toBe('github_pat_old')
  })

  it('sends you to PR Sift’s own page to type a token from inside the review', async () => {
    const wrapper = await mountForm({}, {}, github)
    expect(wrapper.find('#settings-token').exists()).toBe(false)
    await buttonIn(wrapper, 'token', 'Add a token')!.trigger('click')
    expect(vi.mocked(chrome.runtime.sendMessage).mock.calls.map(([message]) => message)).toContainEqual({
      type: 'options',
      section: 'token',
    })
  })

  it('removes a stored token', async () => {
    const wrapper = await mountForm({ token: 'github_pat_old' }, { layout: 'page' }, github)
    expect(await pickFrom(buttonIn(wrapper, 'token', 'Manage')!, 'Disconnect')).toBe(true)
    expect('token' in store).toBe(false)
    expect(wrapper.find('#settings-token').exists()).toBe(true)
    expect(section(wrapper, 'token').text()).toContain('Token removed')
  })

  it('changes a stored token in place, and Cancel keeps the old one', async () => {
    const wrapper = await mountForm({ token: 'github_pat_old' }, { layout: 'page' }, github)
    await pickFrom(buttonIn(wrapper, 'token', 'Manage')!, 'Change token')
    expect(document.activeElement).toBe(wrapper.find('#settings-token').element)
    await wrapper.find('#settings-token').setValue('github_pat_new')
    await buttonIn(wrapper, 'token', 'Cancel')!.trigger('click')
    await flushPromises()
    expect(store.token).toBe('github_pat_old')
    expect(section(wrapper, 'token').text()).toContain('@sam')
  })
})

describe('SettingsForm saved filters', () => {
  const chips = (wrapper: Wrapper) => section(wrapper, 'filters').findAll('[data-filter]')
  const example = (wrapper: Wrapper, name: string) => buttonIn(wrapper, 'filters', `Add the ${name} example`)
  const addMenu = (wrapper: Wrapper) =>
    section(wrapper, 'filters')
      .findAll('button')
      .find((b) => b.text() === 'Add')!

  it('edits the stored presets as chips, with no JSON', async () => {
    const wrapper = await mountForm({ settings: { presets: [{ name: 'API', include: ['api/**', 'routes/**'], includeHidden: true }] } })
    expect(section(wrapper, 'filters').find('h3').text()).toBe('Saved filters')
    expect(section(wrapper, 'filters').text()).not.toContain('JSON')
    expect(editor(wrapper).exists()).toBe(false)
    await chip(wrapper, 'API').trigger('click')
    expect(chip(wrapper, 'API').attributes('aria-pressed')).toBe('true')
    expect((editor(wrapper).find('input').element as HTMLInputElement).value).toBe('API')
    expect(
      editor(wrapper)
        .findAll('code')
        .map((c) => c.text()),
    ).toEqual(['api/**', 'routes/**'])
    expect(editor(wrapper).find('[role="switch"]').attributes('data-state')).toBe('checked')
    await chip(wrapper, 'API').trigger('click')
    expect(editor(wrapper).exists()).toBe(false)
  })

  it('opens one filter at a time', async () => {
    const presets = ['API', 'Web'].map((name) => ({ name, include: [`${name}/**`] }))
    const wrapper = await mountForm({ settings: { presets } })
    await chip(wrapper, 'API').trigger('click')
    await chip(wrapper, 'Web').trigger('click')
    expect(wrapper.findAll('[data-filter-editor]')).toHaveLength(1)
    expect((editor(wrapper).find('input').element as HTMLInputElement).value).toBe('Web')
  })

  it('adds a filter once it has a name and a path', async () => {
    const wrapper = await mountForm({ settings: { presets: [{ include: ['docs/**'], includeHidden: false, name: 'Docs' }] } })
    await pickFrom(addMenu(wrapper), 'New filter')
    const name = editor(wrapper).find('input')
    expect(document.activeElement).toBe(name.element)

    await name.setValue('Go')
    await name.trigger('blur')
    await flushPromises()
    // Chrome gives stored objects back with sorted keys. That is no change, so the unfinished filter stays.
    expect(saved().presets).toHaveLength(1)
    expect(chips(wrapper)).toHaveLength(2)
    await chip(wrapper, 'Go').trigger('click')
    expect(chip(wrapper, 'Go').find('[aria-label="Needs a name and a path"]').exists()).toBe(true)

    await chip(wrapper, 'Go').trigger('click')
    await addPath(wrapper, 'Add a path', '**/*.go')
    expect(saved().presets?.[1]).toEqual({ name: 'Go', include: ['**/*.go'], includeHidden: false })
  })

  it('says when another filter has the name', async () => {
    const presets = ['API', 'Web'].map((name) => ({ name, include: [`${name}/**`] }))
    const wrapper = await mountForm({ settings: { presets } })
    await chip(wrapper, 'Web').trigger('click')
    await editor(wrapper).find('input').setValue('api')
    expect(editor(wrapper).text()).toContain('Another filter has this name')
  })

  it('saves edits after a pause, and the hidden files switch right away', async () => {
    const wrapper = await mountForm({ settings: { presets: [{ name: 'API', include: ['api/**'] }] } })
    await chip(wrapper, 'API').trigger('click')
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    await editor(wrapper).find('input').setValue('Server')
    await vi.advanceTimersByTimeAsync(SAVE_DELAY)
    await flushPromises()
    expect(saved().presets).toEqual([{ name: 'Server', include: ['api/**'], includeHidden: false }])

    await editor(wrapper).find('[role="switch"]').trigger('click')
    await flushPromises()
    expect(saved().presets).toEqual([{ name: 'Server', include: ['api/**'], includeHidden: true }])
  })

  it('keeps focus in the name when another stored value arrives while typing', async () => {
    const wrapper = await mountForm({ settings: { presets: [{ name: 'Lang', include: ['lang/**'] }] } }, { section: 'filters' })
    await chip(wrapper, 'Lang').trigger('click')
    const name = editor(wrapper).find('input').element as HTMLInputElement
    name.focus()
    const listeners = vi.mocked(chrome.storage.onChanged.addListener).mock.calls.map(([listener]) => listener)
    for (const listener of listeners) listener({ settings: { newValue: { presets: [{ name: 'Lang', include: ['old/**'] }] } } }, 'local')
    await flushPromises()
    expect(editor(wrapper).find('input').element).toBe(name)
    expect(document.activeElement).toBe(name)
  })

  it('deletes a filter', async () => {
    const presets = ['API', 'Web'].map((name) => ({ name, include: [`${name}/**`] }))
    const wrapper = await mountForm({ settings: { presets } })
    await chip(wrapper, 'API').trigger('click')
    await buttonIn(wrapper, 'filters', 'Delete API')!.trigger('click')
    await flushPromises()
    expect(chips(wrapper)).toHaveLength(1)
    expect(editor(wrapper).exists()).toBe(false)
    expect(document.activeElement).toBe(addMenu(wrapper).element)
    expect(saved().presets).toEqual([{ name: 'Web', include: ['Web/**'], includeHidden: false }])
  })

  it('offers examples while there is no filter, and keeps offering until Filters is left', async () => {
    const wrapper = await mountForm({}, { tab: 'files' })
    for (const name of ['Backend', 'Frontend', 'Tests', 'Docs', 'AI']) expect(example(wrapper, name)).toBeDefined()
    expect(example(wrapper, 'Python')).toBeUndefined()
    await example(wrapper, 'AI')!.trigger('click')
    await flushPromises()
    expect(saved().presets).toEqual([
      {
        name: 'AI',
        include: ['**/CLAUDE.md', '**/AGENTS.md', '.claude/**', '.cursor/**', '.github/copilot-instructions.md', '**/*.mdc'],
        includeHidden: false,
      },
    ])
    expect(example(wrapper, 'AI')).toBeUndefined()
    expect(example(wrapper, 'Backend')).toBeDefined()

    await wrapper.setProps({ tab: 'general' })
    await wrapper.setProps({ tab: 'files' })
    expect(example(wrapper, 'Backend')).toBeUndefined()
  })

  it('has every example behind Add, but none whose name is already used', async () => {
    const wrapper = await mountForm({ settings: { presets: [{ name: 'docs', include: ['handbook/**'] }] } })
    expect(await pickFrom(addMenu(wrapper), 'Add the Docs example')).toBe(false)
    expect([...document.querySelectorAll('[role="menuitem"]')].map((i) => i.textContent?.trim())).toEqual([
      'New filter',
      'Backend',
      'Frontend',
      'Tests',
      'AI',
      'JavaScript',
      'Python',
      'PHP',
      'Go',
      'Java',
    ])
    ;[...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((i) => i.textContent?.trim() === 'Python')!.click()
    await flushPromises()
    expect(saved().presets?.map((p) => p.name)).toEqual(['docs', 'Python'])
  })
})

describe('SettingsForm sections', () => {
  let scrolled: Element[]

  beforeEach(() => {
    scrolled = []
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
      scrolled.push(this)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('scrolls to the section it opens on and moves the keyboard there', async () => {
    const wrapper = await mountForm({}, { section: 'merging' })
    // A second, settling scroll may land on the same section once the connection row has loaded.
    expect(scrolled.length).toBeGreaterThan(0)
    expect(scrolled.every((el) => el === section(wrapper, 'merging').element)).toBe(true)
    expect(document.activeElement).toBe(section(wrapper, 'merging').element)
  })

  it('opens the co-author list when asked for the merging settings', async () => {
    const wrapper = await mountForm({}, { section: 'merging' })
    expect(wrapper.find('input[aria-label="Add a name or email"]').exists()).toBe(true)
  })

  it('opens the tab of a section on request and scrolls to it', async () => {
    const wrapper = await mountForm()
    expect(scrolled).toEqual([])
    await wrapper.vm.scrollToSection('hidden')
    expect(section(wrapper, 'files').isVisible()).toBe(true)
    expect(section(wrapper, 'general').isVisible()).toBe(false)
    expect(scrolled).toEqual([section(wrapper, 'hidden').find('h3').element])
    await wrapper.setProps({ section: 'tree' })
    await flushPromises()
    expect(section(wrapper, 'appearance').isVisible()).toBe(true)
    expect(scrolled.at(-1)).toBe(section(wrapper, 'tree').find('h3').element)
  })
})
