import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { lineAt, STEPS } from '../../../src/features/welcome/steps'
import { THEME_STYLES } from '../../../src/features/appearance/useAppearance'
import Welcome from '../../../src/features/welcome/Welcome.vue'
import { PULLS_PAGE, SAMPLE_PR_PAGE } from '../../../src/lib/links'
import { installChrome } from '../../helpers/chrome'

enableAutoUnmount(afterEach)

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
})

function open() {
  const wrapper = mount(Welcome, { attachTo: document.body })
  const press = async (label: string) => {
    await wrapper
      .findAll('button')
      .find((b) => b.text() === label)!
      .trigger('click')
    await flushPromises()
  }
  const key = async (name: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: name }))
    await flushPromises()
  }
  const title = () => wrapper.find('h1').text()
  return { wrapper, press, key, title }
}

describe('Welcome', () => {
  it('shows one thing on each step, with its film, and ends on GitHub', async () => {
    const { wrapper, press, title } = open()
    const seen: string[] = []
    for (const step of STEPS.slice(0, -1)) {
      seen.push(title())
      expect(wrapper.find('video').attributes('aria-label')).toContain(step.lines[0]!.text)
      await press('Next')
    }
    expect(seen).toEqual(['Open it', 'Hide the noise', 'See what changed', 'Leave a note', 'Ask your AI'])
    expect(title()).toBe('Make it yours')
    expect(wrapper.find('.welcome-foot a').attributes('href')).toBe(PULLS_PAGE)
    expect(wrapper.findAll('.welcome-extra a').map((a) => a.attributes('href'))).toEqual([SAMPLE_PR_PAGE])
  })

  it('says why it is there after an update, and ends with what is new', async () => {
    location.hash = '#updated'
    const { wrapper, press } = open()
    expect(wrapper.find('.welcome-why').text()).toContain('PR Sift was updated')
    await press('Skip')
    expect(wrapper.find('.welcome-why').exists()).toBe(false)
    expect(wrapper.find('.welcome-foot a').attributes('href')).toBe('./whats-new.html#new')
    location.hash = ''
    expect(open().wrapper.find('.welcome-why').exists()).toBe(false)
  })

  it('keeps Back and Next in the same bar on every step', async () => {
    const { wrapper, press, title } = open()
    const back = () => wrapper.find('.welcome-foot > :first-child')
    const next = () => wrapper.find('.welcome-foot > :last-child > :last-child')
    expect(back().attributes('disabled')).toBeDefined()
    for (let i = 0; i < STEPS.length; i++) {
      expect(back().classes()).toContain('welcome-back')
      expect(next().classes()).toContain('welcome-next')
      if (i < STEPS.length - 1) await press('Next')
    }
    await press('Back')
    expect(title()).toBe('Ask your AI')
  })

  it('moves with the arrow keys, stops at both ends and can be skipped', async () => {
    const { press, key, title } = open()
    await key('ArrowLeft')
    expect(title()).toBe('Open it')
    await key('ArrowRight')
    expect(title()).toBe('Hide the noise')
    await press('Skip')
    expect(title()).toBe('Make it yours')
    await key('ArrowRight')
    expect(title()).toBe('Make it yours')
  })

  it('adds the ready filter of a language, and takes it out again, next to the ones already saved', async () => {
    fake.store.settings = { presets: [{ name: 'Mine', include: ['*.sql'] }] }
    const { wrapper, press } = open()
    await press('Next')
    const names = () => (fake.store.settings as { presets: { name: string }[] }).presets.map((p) => p.name)
    await press('Python')
    expect(names()).toEqual(['Mine', 'Python'])
    expect(wrapper.find('.welcome-chips [aria-pressed="true"]').text()).toBe('Python')
    await press('Python')
    expect(names()).toEqual(['Mine'])
  })

  it('applies a theme on the press, with PR Sift first, and keeps its own look', async () => {
    const { wrapper, press } = open()
    await press('Skip')
    expect(wrapper.findAll('.look-tile .look-name').map((t) => t.text())).toEqual(THEME_STYLES.map((t) => t.label))
    const line = () => wrapper.find('.welcome-lines [aria-current]').text()
    expect(line()).toBe('Press the look you like.')
    await wrapper.find('[data-theme-style="mono"]').trigger('click')
    await wrapper.find('[data-code-theme="gruvbox"]').trigger('click')
    await flushPromises()
    expect(fake.store.settings).toMatchObject({ themeStyle: 'mono', codeTheme: 'gruvbox' })
    expect(wrapper.find('.look-sample').attributes('data-style')).toBe('mono')
    expect(wrapper.attributes('data-style')).toBe('prsift')
    expect(line()).toBe('It’s saved right away.')
  })

  it('has one plain switch for light and dark, and a sample to try', async () => {
    const { wrapper, press } = open()
    await press('Skip')
    expect(wrapper.findAll('.own-switch button').map((b) => b.text())).toEqual(['System', 'Light', 'Dark'])
    await press('Dark')
    expect(fake.store.settings).toMatchObject({ theme: 'dark' })
    expect(wrapper.find('.own-switch [aria-pressed="true"]').text()).toBe('Dark')
    expect(wrapper.find('.welcome-sample').text()).toBe('Try a sample pull request')
    expect(wrapper.find('.welcome-sample').attributes('href')).toBe(SAMPLE_PR_PAGE)
  })

  it('goes through the themes with the arrow keys without leaving the step', async () => {
    const { wrapper, press, title } = open()
    await press('Skip')
    await wrapper.find('[data-theme-style="prsift"]').trigger('click')
    await wrapper.find('.look-tiles').trigger('keydown', { key: 'ArrowRight' })
    await flushPromises()
    expect(fake.store.settings).toMatchObject({ themeStyle: 'github' })
    await wrapper.find('.look-tiles').trigger('keydown', { key: 'ArrowLeft' })
    await flushPromises()
    expect(fake.store.settings).toMatchObject({ themeStyle: 'prsift' })
    expect(title()).toBe('Make it yours')
  })
})

describe('lineAt', () => {
  it('follows the film', () => {
    const hide = STEPS.find((s) => s.id === 'hide')!
    expect([0, 1.5, 1.7, 5, 6, 60].map((t) => lineAt(hide, t))).toEqual([0, 0, 1, 1, 2, 2])
  })
})
