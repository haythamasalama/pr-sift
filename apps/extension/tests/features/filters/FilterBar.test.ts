import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import FilterBar from '../../../src/features/filters/FilterBar.vue'
import TypeChip from '../../../src/features/filters/TypeChip.vue'
import { portalTargetKey } from '../../../src/lib/portal'
import type { ExtChip } from '../../../src/lib/types'
import { file } from '@pr-sift/core/testing'

const chips: ExtChip[] = [
  { ext: '.php', label: '.php', count: 3, custom: false },
  { ext: '.ts', label: '.ts', count: 2, state: 'include', custom: false },
  { ext: '.stub', label: '.stub', count: 0, custom: true },
  { ext: 'status:removed', label: 'deleted', count: 1, custom: false },
]

const mountBar = () =>
  mount(FilterBar, {
    props: {
      chips,
      listedCount: 4,
      viewedInView: [file('a.php'), file('b.php')],
      hiddenCount: 1,
      filtersActive: false,
      reviewMode: true,
      showHidden: false,
      diffMode: 'unified' as const,
    },
  })

const button = (wrapper: ReturnType<typeof mountBar>, text: string) => wrapper.findAll('button').find((b) => b.text().includes(text))!

describe('FilterBar', () => {
  it('renders extension chips and the separate status group', () => {
    const wrapper = mountBar()
    expect(wrapper.text()).toContain('.php')
    expect(wrapper.text()).toContain('deleted')
    expect(wrapper.find('[data-slot=separator]').exists()).toBe(true)
  })

  it('asks to expand or collapse every file', async () => {
    const wrapper = mountBar()
    await wrapper.find('[aria-label="Collapse all files"]').trigger('click')
    await wrapper.find('[aria-label="Expand all files"]').trigger('click')
    expect(wrapper.emitted('expandFiles')).toEqual([[false], [true]])
  })

  it('keeps the saved filters in one switch, each with its count, and All to leave them', async () => {
    const wrapper = mountBar()
    expect(wrapper.find('[aria-label="Saved filters"]').exists()).toBe(false)
    await wrapper.setProps({
      presets: [
        { name: 'Backend', include: ['app/**'] },
        { name: 'Docs', include: ['**/*.md'] },
      ],
      presetCounts: new Map([
        ['', 6],
        ['Backend', 4],
        ['Docs', 1],
      ]),
      activePreset: 'Backend',
    })
    const saved = wrapper.get('[aria-label="Saved filters"]').findAll('button')
    expect(saved.map((b) => [b.text().replace(/\s+/g, ' '), b.attributes('aria-pressed')])).toEqual([
      ['All 6', 'false'],
      ['Backend 4', 'true'],
      ['Docs 1', 'false'],
    ])
    await saved[0]!.trigger('click')
    await saved[2]!.trigger('click')
    expect(wrapper.emitted('selectPreset')).toEqual([['Backend'], ['Docs']])
  })

  it('emits the chip key when a chip is clicked', async () => {
    const wrapper = mountBar()
    await button(wrapper, '.php').trigger('click')
    await button(wrapper, 'deleted').trigger('click')
    expect(wrapper.emitted('toggleExtension')).toEqual([
      ['.php', false],
      ['status:removed', false],
    ])
  })

  it('asks to always hide a type on shift-click and right-click', async () => {
    const wrapper = mountBar()
    await button(wrapper, '.php').trigger('click', { shiftKey: true })
    await button(wrapper, '.php').trigger('contextmenu')
    expect(wrapper.emitted('toggleExtension')).toEqual([
      ['.php', true],
      ['.php', true],
    ])
  })

  it('offers to reset filters only when some filter is active', async () => {
    const idle = mountBar()
    expect(idle.text()).not.toContain('Reset')
    const active = mount(FilterBar, {
      props: {
        chips,
        listedCount: 4,
        viewedInView: [file('a.php'), file('b.php')],
        hiddenCount: 1,
        filtersActive: true,
        reviewMode: true,
        showHidden: false,
        diffMode: 'unified' as const,
      },
    })
    await active
      .findAll('button')
      .find((b) => b.text().includes('Reset'))!
      .trigger('click')
    expect(active.emitted('resetFilters')).toHaveLength(1)
  })

  it('shows reset filters after every chip, so the chips do not move when it appears', () => {
    const wrapper = mount(FilterBar, {
      props: {
        chips,
        listedCount: 4,
        viewedInView: [file('a.php')],
        hiddenCount: 1,
        filtersActive: true,
        reviewMode: true,
        showHidden: false,
        diffMode: 'unified' as const,
      },
    })
    const labels = wrapper.findAll('button').map((b) => b.text())
    const reset = labels.findIndex((t) => t.includes('Reset'))
    const lastChip = labels.findIndex((t) => t.includes('deleted'))
    expect(reset).toBeGreaterThan(lastChip)
  })

  it('marks a chosen chip in its own colour and a hidden one as taken away', () => {
    const chip = (over: Partial<ExtChip>) =>
      mount(TypeChip, { props: { chip: { ext: '.ts', label: '.ts', count: 3, custom: false, ...over } } }).get('button')
    expect(chip({ state: 'include' }).attributes('aria-pressed')).toBe('true')
    expect(chip({ ext: 'status:added', label: 'added', state: 'include' }).classes()).toContain('[--hue:var(--add-fg)]')
    expect(chip({ ext: 'status:modified', label: 'modified', state: 'include' }).classes()).toContain('[--hue:var(--attention)]')
    const hidden = chip({ state: 'exclude' })
    expect(hidden.attributes('aria-pressed')).toBe('false')
    expect(hidden.find('svg').exists()).toBe(true)
    expect(hidden.get('.line-through').text()).toBe('.ts')
    expect(chip({}).find('svg').exists()).toBe(false)
  })

  it('lets custom types be removed', async () => {
    const wrapper = mountBar()
    await wrapper.find('[aria-label="Remove custom type"]').trigger('click')
    expect(wrapper.emitted('removeExtension')).toEqual([['.stub']])
  })

  it('adds a new type from the inline input', async () => {
    const wrapper = mountBar()
    await button(wrapper, 'type').trigger('click')
    const input = wrapper.find('input')
    await input.setValue('.blade.php')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('addExtension')).toEqual([['.blade.php']])
  })

  it('shows how many files in the view are viewed', () => {
    expect(button(mountBar(), 'Viewed').text()).toContain('2')
  })

  it('lists saved filters before the types, so they keep their place, and hides one on right-click', async () => {
    const wrapper = mount(FilterBar, {
      props: {
        chips,
        listedCount: 4,
        viewedInView: [],
        hiddenCount: 0,
        filtersActive: false,
        reviewMode: false,
        showHidden: false,
        diffMode: 'unified' as const,
        presets: [{ name: 'Tests', include: ['tests/**'] }],
        hiddenPresets: ['Tests'],
      },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(document.createElement('div')) } },
    })
    const texts = wrapper.findAll('button').map((b) => b.text())
    expect(texts.findIndex((t) => t.startsWith('.php'))).toBeGreaterThan(texts.indexOf('Tests'))
    const button = wrapper.findAll('button').find((b) => b.text() === 'Tests')!
    expect(button.get('.line-through').text()).toBe('Tests')
    await button.trigger('contextmenu')
    expect(wrapper.emitted('hidePreset')).toEqual([['Tests']])
    await button.trigger('click')
    expect(wrapper.emitted('selectPreset')).toEqual([['Tests']])
    // Windows and Linux touchpads may have no right-click: a modifier click hides too.
    await button.trigger('click', { shiftKey: true })
    await button.trigger('click', { ctrlKey: true })
    expect(wrapper.emitted('hidePreset')).toEqual([['Tests'], ['Tests'], ['Tests']])
    expect(wrapper.emitted('selectPreset')).toHaveLength(1)
  })

  it('keeps the folders you always hide in one button, and only when they have files here', async () => {
    const target = document.createElement('div')
    document.body.append(target)
    const folder = (name: string, count: number): ExtChip => ({ ext: `folder:${name}`, label: name, count, state: 'exclude', custom: true })
    const props = {
      chips: [...chips, folder('.github', 2), folder('.claude', 0)],
      listedCount: 4,
      viewedInView: [],
      hiddenCount: 2,
      filtersActive: false,
      reviewMode: false,
      showHidden: false,
      diffMode: 'unified' as const,
    }
    const wrapper = mount(FilterBar, { props, global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } }, attachTo: target })
    expect(wrapper.text()).not.toContain('.github')
    await wrapper
      .findAll('button')
      .find((b) => b.text().trim().startsWith('Hidden folders'))!
      .trigger('click')
    await flushPromises()
    const row = [...target.querySelectorAll('button')].find((b) => b.textContent?.includes('.github'))!
    row.click()
    expect(wrapper.emitted('toggleExtension')).toEqual([['folder:.github', false]])
    await wrapper.setProps({ chips: [...chips, folder('.claude', 0)] })
    expect(wrapper.text()).not.toContain('Folders')
    wrapper.unmount()
    target.remove()
  })

  it('shows the hidden count only when files are hidden', async () => {
    const none = mountBar()
    await none.setProps({ hiddenCount: 0 })
    expect(none.text()).not.toContain('Hidden')
    await none.setProps({ hiddenCount: 2 })
    const button = none.findAll('button').find((b) => b.text().startsWith('Hidden files'))!
    expect(button.text()).toContain('2')
    await button.trigger('click')
    expect(none.emitted('update:showHidden')).toEqual([[true]])
  })

  it('saves the current types and folders as a named filter', async () => {
    const target = document.createElement('div')
    document.body.appendChild(target)
    const wrapper = mount(FilterBar, {
      props: {
        chips,
        listedCount: 4,
        viewedInView: [],
        hiddenCount: 1,
        filtersActive: true,
        reviewMode: true,
        showHidden: false,
        diffMode: 'unified' as const,
        viewPatterns: ['src/**/*.ts'],
      },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
      attachTo: document.body,
    })
    await button(wrapper, 'Save view').trigger('click')
    await vi.waitFor(() => expect(document.querySelector('input[aria-label="Filter name"]')).not.toBeNull())
    expect(document.body.textContent).toContain('src/**/*.ts')
    const input = document.querySelector<HTMLInputElement>('input[aria-label="Filter name"]')!
    input.value = 'Frontend'
    input.dispatchEvent(new Event('input'))
    await flushPromises()
    input.closest('form')!.dispatchEvent(new Event('submit'))
    expect(wrapper.emitted('saveView')).toEqual([['Frontend']])
    wrapper.unmount()
  })

  it('offers Save view only when types or folders are chosen', () => {
    expect(mountBar().text()).not.toContain('Save view')
  })

  it('folds types after the first five behind "+N more" and keeps a chosen one in the row', async () => {
    const many: ExtChip[] = ['.a', '.b', '.c', '.d', '.e', '.f', '.g', '.h'].map((ext, i) => ({
      ext,
      label: ext,
      count: 10 - i,
      custom: false,
      ...(ext === '.h' ? { state: 'include' as const } : {}),
    }))
    const wrapper = mount(FilterBar, {
      props: {
        chips: many,
        listedCount: 8,
        viewedInView: [],
        hiddenCount: 0,
        filtersActive: false,
        reviewMode: false,
        showHidden: false,
        diffMode: 'unified' as const,
      },
    })
    expect(wrapper.text()).not.toContain('.f')
    expect(wrapper.text()).toContain('.h')
    await button(wrapper, 'More 2').trigger('click')
    const menu = document.querySelector('[role="dialog"]')!
    expect([...menu.querySelectorAll('button')].map((b) => b.textContent!.replace(/\s+/g, ''))).toEqual(['.f5', '.g4'])
    menu.querySelector('button')!.click()
    expect(wrapper.emitted('toggleExtension')).toEqual([['.f', false]])
    wrapper.unmount()
  })

  it('hides viewed files with a switch that has its name beside it', async () => {
    const wrapper = mountBar()
    const toggle = wrapper.get('[role=switch]')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(toggle.element.closest('label')!.textContent!.trim()).toBe('Hide viewed')
    await toggle.trigger('click')
    expect(wrapper.emitted('update:reviewMode')).toEqual([[false]])
  })

  it('offers the viewed list only while viewed files are hidden', async () => {
    const wrapper = mountBar()
    expect(wrapper.text()).toContain('Viewed')
    await wrapper.setProps({ reviewMode: false })
    expect(wrapper.findAll('button').some((b) => /^Viewed/.test(b.text()))).toBe(false)
  })
})
