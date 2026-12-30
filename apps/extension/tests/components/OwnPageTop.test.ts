import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OwnPageTop from '../../src/components/OwnPageTop.vue'
import { WEBSITE_URL } from '../../src/lib/links'
import { installChrome } from '../helpers/chrome'

const linksOf = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('a').map((a) => a.attributes('aria-label') ?? a.text())

describe('the bar on PR Sift’s own pages', () => {
  it('leads to what is new, the changelog and the settings, marks the open one, and its logo leads to the website', async () => {
    installChrome()
    const wrapper = mount(OwnPageTop, { props: { tab: 'changelog' } })
    await flushPromises()
    expect(linksOf(wrapper)).toEqual(['PR Sift website', 'What’s new', 'Changelog', 'Settings'])
    expect(wrapper.find('a').attributes('href')).toBe(WEBSITE_URL)
    expect(wrapper.findAll('[aria-current]').map((a) => a.text())).toEqual(['Changelog'])
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('has one mark that rests on the open page, follows the pointer and comes back', async () => {
    installChrome()
    const wrapper = mount(OwnPageTop, { props: { tab: 'changelog' } })
    wrapper.findAll<HTMLElement>('.own-bar-links a').forEach((a, i) => Object.defineProperty(a.element, 'offsetLeft', { value: i * 100 }))
    window.dispatchEvent(new Event('resize'))
    await flushPromises()
    const at = () => wrapper.find<HTMLElement>('.own-bar-mark').attributes('style')
    expect(at()).toContain('100px')
    await wrapper.find('.own-bar-icon svg').trigger('pointerover', { pointerType: 'mouse' })
    expect(at()).toContain('200px')
    await wrapper.find('.own-bar-links').trigger('pointerleave')
    expect(at()).toContain('100px')
  })

  it('shows no mark on the welcome, which is not in the bar', async () => {
    installChrome()
    const wrapper = mount(OwnPageTop)
    await flushPromises()
    expect(wrapper.find('.own-bar-mark.is-on').exists()).toBe(false)
  })

  it('marks What’s new until it has been read', async () => {
    const { store, chrome } = installChrome()
    chrome.runtime.getManifest.mockReturnValue({ version: '1.11.0', action: { default_title: 'PR Sift' } })
    store.newsFrom = '1.9.0'
    const wrapper = mount(OwnPageTop, { props: { tab: 'settings' } })
    await flushPromises()
    expect(linksOf(wrapper)).toContain('What’s newNew')
  })
})
