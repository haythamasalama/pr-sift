import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ReviewTab from '../../../src/features/nav/ReviewTab.vue'
import { shortTitle, type OpenTab } from '../../../src/features/nav/tabItems'

const tab: OpenTab = {
  key: 'review:acme/shop#484',
  number: '#484',
  href: '/acme/shop/pull/484',
  pr: { owner: 'acme', repo: 'shop', number: 484 },
  title: 'feat(cart): show the cart in a drawer',
  done: 10,
  total: 40,
}

describe('shortTitle', () => {
  it.each([
    ['feat(cart): show the cart in a drawer', 'Show the cart in a drawer'],
    ['fix!: round once', 'Round once'],
    ['Bill usage for part of a period', 'Bill usage for part of a period'],
    ['', ''],
  ])('reads %j as %j', (title, short) => expect(shortTitle(title)).toBe(short))
})

describe('ReviewTab', () => {
  it('has the number at all times, and the title once it is on screen', async () => {
    const wrapper = mount(ReviewTab, { props: { tab, on: false } })
    const link = wrapper.get('a')
    expect(link.text()).toBe('#484')
    expect(link.attributes('aria-label')).toBe('#484 feat(cart): show the cart in a drawer')
    expect(wrapper.find('[aria-label="Close #484"]').exists()).toBe(false)
    await wrapper.setProps({ on: true })
    expect(link.text()).toBe('#484Show the cart in a drawer')
    expect(link.attributes('aria-current')).toBe('page')
    await wrapper.get('[aria-label="Close #484"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('has room for the title in the sidebar, open or not', () => {
    expect(
      mount(ReviewTab, { props: { tab, on: false, side: true } })
        .get('a')
        .text(),
    ).toBe('#484Show the cart in a drawer')
  })

  it('leaves a click with a modifier to the browser, and closes on a middle click', async () => {
    const wrapper = mount(ReviewTab, { props: { tab, on: false } })
    await wrapper.get('a').trigger('click', { metaKey: true })
    expect(wrapper.emitted('pick')).toBeUndefined()
    await wrapper.get('a').trigger('auxclick', { button: 1 })
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
