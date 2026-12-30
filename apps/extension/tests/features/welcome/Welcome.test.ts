import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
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
  const title = () => wrapper.find('h1').text()
  return { wrapper, press, title }
}

describe('Welcome', () => {
  it('goes through five steps at the person’s own pace and ends on GitHub', async () => {
    const { wrapper, press, title } = open()
    expect(title()).toBe('This is PR Sift')
    expect(wrapper.findAll('nav li')).toHaveLength(5)
    for (let i = 0; i < 4; i++) await press('Continue')
    expect(title()).toBe('Find it in two places')
    expect(wrapper.findAll('[data-end] a').map((a) => a.attributes('href'))).toEqual([PULLS_PAGE, SAMPLE_PR_PAGE])
  })

  it('moves with the arrow keys, stops at both ends and skips to where PR Sift is', async () => {
    const { press, title } = open()
    const key = async (name: string) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: name }))
      await flushPromises()
    }
    await key('ArrowLeft')
    expect(title()).toBe('This is PR Sift')
    await key('ArrowRight')
    expect(title()).toBe('Hide what you don’t read')
    await press('Skip')
    expect(title()).toBe('Find it in two places')
    await key('ArrowRight')
    expect(title()).toBe('Find it in two places')
  })

  it('hides files with Shift and says what to try next', async () => {
    const { wrapper, press } = open()
    await press('Continue')
    const says = () => wrapper.find('.demo-foot').text()
    expect(says()).toContain('Hold Shift and click .json')
    await wrapper.find('[data-type=".json"]').trigger('click', { shiftKey: true })
    expect(says()).toContain('Now Shift-click the tests folder')
    await wrapper.find('[data-folder="tests"]').trigger('click', { shiftKey: true })
    expect(says()).toContain('7 of 18 files')
  })

  it('writes a note, then lets the AI answer it', async () => {
    const { wrapper, press } = open()
    await press('3 Notes and AI')
    await wrapper.find('.notes-plus').trigger('click')
    await press('Save note')
    expect(wrapper.text()).not.toContain('Your AIThen')
    await press('Ask your AI')
    expect(wrapper.find('.notes-answer').text()).toContain('Return 0 before it')
  })

  it('saves the theme and code colors that are picked', async () => {
    const { wrapper, press } = open()
    await press('4 Colors')
    await wrapper.find('[data-theme-style="mono"]').trigger('click')
    await wrapper.find('[data-code-theme="gruvbox"]').trigger('click')
    await flushPromises()
    expect(fake.store.settings).toMatchObject({ themeStyle: 'mono', codeTheme: 'gruvbox' })
    // The page itself keeps PR Sift's look.
    expect(wrapper.attributes('data-style')).toBe('prsift')
    expect(wrapper.find('.look-preview').attributes('data-style')).toBe('mono')
  })

  it('says so once the icon is pinned', async () => {
    fake.chrome.action.getUserSettings.mockResolvedValue({ isOnToolbar: true })
    const { wrapper, press } = open()
    await press('5 Where it is')
    expect(wrapper.find('.places-list').text()).toContain('Pinned')
  })
})
