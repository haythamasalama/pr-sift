import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OwnPageTop from '../../src/components/OwnPageTop.vue'
import { WEBSITE_URL } from '../../src/lib/links'
import { installChrome } from '../helpers/chrome'

const linksOf = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('a').map((a) => a.text() || a.attributes('aria-label'))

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

  it('marks What’s new until it has been read', async () => {
    const { store, chrome } = installChrome()
    chrome.runtime.getManifest.mockReturnValue({ version: '1.11.0', action: { default_title: 'PR Sift' } })
    store.newsFrom = '1.9.0'
    const wrapper = mount(OwnPageTop, { props: { tab: 'settings' } })
    await flushPromises()
    expect(linksOf(wrapper)).toContain('What’s newNew')
  })
})
