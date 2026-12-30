import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import OwnPageTop from '../../src/components/OwnPageTop.vue'
import { PULLS_PAGE, WEBSITE_URL } from '../../src/lib/links'
import { installChrome } from '../helpers/chrome'

enableAutoUnmount(afterEach)

let fake: ReturnType<typeof installChrome>
beforeEach(() => {
  fake = installChrome()
})

describe('the bar on PR Sift’s own pages', () => {
  it('has the three pages, marks the open one, and leads to the website and GitHub', () => {
    const wrapper = mount(OwnPageTop, { props: { tab: 'changelog' } })
    const links = wrapper.findAll('a')
    expect(links.map((a) => a.text())).toEqual(['', 'Welcome', 'What’s new', 'Changelog', 'Open GitHub'])
    expect(links[0]!.attributes('href')).toBe(WEBSITE_URL)
    expect(links.at(-1)!.attributes('href')).toBe(PULLS_PAGE)
    expect(wrapper.findAll('[aria-current]').map((a) => a.text())).toEqual(['Changelog'])
  })

  it('switches between light and dark, and saves nothing before that', async () => {
    const wrapper = mount(OwnPageTop, { props: { tab: 'welcome' } })
    await flushPromises()
    expect(fake.store.settings).toBeUndefined()
    const mode = wrapper.find('[aria-label="Switch between light and dark"]')
    await mode.trigger('click')
    await flushPromises()
    expect(fake.store.settings).toMatchObject({ theme: 'dark' })
    await mode.trigger('click')
    await flushPromises()
    expect(fake.store.settings).toMatchObject({ theme: 'light' })
  })
})
