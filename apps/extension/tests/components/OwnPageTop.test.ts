import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import OwnPageTop from '../../src/components/OwnPageTop.vue'
import { WEBSITE_URL } from '../../src/lib/links'

describe('the bar on PR Sift’s own pages', () => {
  it('has the three pages and an icon for the settings, marks the open one, and its logo leads to the website', () => {
    const wrapper = mount(OwnPageTop, { props: { tab: 'changelog' } })
    const links = wrapper.findAll('a')
    expect(links.map((a) => a.text() || a.attributes('aria-label'))).toEqual([
      'PR Sift website',
      'Welcome',
      'What’s new',
      'Changelog',
      'Settings',
    ])
    expect(links[0]!.attributes('href')).toBe(WEBSITE_URL)
    expect(wrapper.findAll('[aria-current]').map((a) => a.text())).toEqual(['Changelog'])
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
