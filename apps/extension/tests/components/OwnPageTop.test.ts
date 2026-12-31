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

  it('has one mark, only under the link you point at, and it slides to the next one', async () => {
    installChrome()
    const wrapper = mount(OwnPageTop, { props: { tab: 'changelog' } })
    wrapper.findAll<HTMLElement>('.own-bar-links a').forEach((a, i) => Object.defineProperty(a.element, 'offsetLeft', { value: i * 100 }))
    await flushPromises()
    const mark = () => wrapper.find<HTMLElement>('.own-bar-mark')
    expect(mark().classes()).not.toContain('is-on')
    await wrapper.find('.own-bar-icon svg').trigger('pointerover', { pointerType: 'mouse' })
    expect(mark().attributes('style')).toContain('200px')
    expect(mark().classes()).toEqual(expect.arrayContaining(['is-on', 'is-still']))
    await wrapper.find('.own-bar-links a').trigger('pointerover', { pointerType: 'mouse' })
    expect(mark().classes()).not.toContain('is-still')
    await wrapper.find('.own-bar-links').trigger('pointerleave')
    expect(mark().classes()).not.toContain('is-on')
  })

  it('is only words at the top of the page, and gets its glass once the page has moved', async () => {
    installChrome()
    const wrapper = mount(OwnPageTop)
    const scrollTo = async (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
      window.dispatchEvent(new Event('scroll'))
      await flushPromises()
      return wrapper.find('.own-bar').classes()
    }
    expect(await scrollTo(0)).not.toContain('is-afloat')
    expect(await scrollTo(200)).toContain('is-afloat')
    expect(await scrollTo(0)).not.toContain('is-afloat')
    wrapper.unmount()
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
