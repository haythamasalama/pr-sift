import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OwnPageTop from '../../src/components/OwnPageTop.vue'
import { WEBSITE_URL } from '../../src/lib/links'

describe('the bar on PR Sift’s own pages', () => {
  it('has the four pages and nothing else, marks the open one, and its logo leads to the website', () => {
    const wrapper = mount(OwnPageTop, { props: { tab: 'settings' } })
    const links = wrapper.findAll('a')
    expect(links.map((a) => a.text())).toEqual(['', 'Welcome', 'What’s new', 'Changelog', 'Settings'])
    expect(links[0]!.attributes('href')).toBe(WEBSITE_URL)
    expect(wrapper.findAll('[aria-current]').map((a) => a.text())).toEqual(['Settings'])
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
