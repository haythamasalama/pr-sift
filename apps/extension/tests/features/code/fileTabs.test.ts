import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { codeFromPath } from '@pr-sift/core'
import CodePanel from '../../../src/features/code/CodePanel.vue'
import { forgetCode } from '../../../src/features/code/useCode'
import { useFileTabs } from '../../../src/features/code/useFileTabs'
import { SHOP, fakeGithub } from '../../helpers/githubCode'

const CART = 'app/Cart/Cart.php'
const COUPON = 'app/Models/Coupon.php'
const USE = 'resources/js/useCart.ts'
const file = (path: string) => ({ kind: 'file' as const, path })

beforeEach(() => {
  sessionStorage.clear()
  forgetCode()
})

describe('useFileTabs', () => {
  const start = () => useFileTabs({ owner: 'acme', repo: 'shop' })
  const paths = (tabs: ReturnType<typeof start>) => tabs.tabs.value.map((tab) => tab.path + (tab.kept ? '' : '~'))

  it('gives a file that is only looked at the place of the one before it', () => {
    const tabs = start()
    tabs.show(file('a'))
    tabs.show(file('b'))
    expect(paths(tabs)).toEqual(['b~'])
    tabs.keep(file('b'))
    tabs.show(file('c'))
    tabs.keep(file('d'))
    tabs.show(file('e'))
    tabs.show(file('b'))
    expect(paths(tabs)).toEqual(['b', 'e~', 'd'])
  })

  it('says which tab stands beside a closed one', () => {
    const tabs = start()
    for (const path of ['a', 'b', 'c']) tabs.keep(file(path))
    expect(tabs.close(file('b'))?.path).toBe('c')
    expect(tabs.close(file('c'))?.path).toBe('a')
    expect(tabs.close(file('gone'))).toBeUndefined()
  })

  it('comes back after a reload, for its own repository, and reads nothing it did not write', () => {
    start().keep(file('a'))
    expect(paths(start())).toEqual(['a'])
    expect(useFileTabs({ owner: 'acme', repo: 'other' }).tabs.value).toEqual([])
    sessionStorage.setItem('pr-sift:files:acme/shop', '[null, {"kind":"file"}, {"kind":"file","path":"b","kept":true}]')
    expect(paths(start())).toEqual(['b'])
    sessionStorage.setItem('pr-sift:files:acme/shop', '{')
    expect(paths(start())).toEqual([])
  })

  it('lets the oldest tab go when there are too many', () => {
    const tabs = start()
    for (let i = 0; i < 25; i++) tabs.keep(file(`f${i}`))
    expect(tabs.tabs.value).toHaveLength(20)
    expect(tabs.tabs.value.at(-1)!.path).toBe('f24')
  })
})

describe('tabs in the code', () => {
  let wrapper: VueWrapper
  const open = async (path: string) => {
    wrapper = mount(CodePanel, { props: { spot: { page: codeFromPath(path)! } }, attachTo: document.documentElement })
    await vi.waitFor(() => expect(wrapper.find('main section, main nav').exists()).toBe(true))
    await flushPromises()
  }
  const row = (path: string) => wrapper.find(`[data-row="${path}"] button[title="${path}"]`)
  const tabs = () =>
    wrapper.findAll('main nav[aria-label="Open files"] button[title]:not([aria-label])').map((tab) => {
      const on = tab.attributes('aria-current') ? '*' : ''
      return on + tab.text() + (tab.attributes('data-kept') ? '' : '~')
    })
  const tab = (name: string) => wrapper.findAll('main nav button').find((b) => b.text().startsWith(name))!
  const moves = () => wrapper.emitted<[{ place: { path: string } }, { replace?: boolean }]>('moved')!
  const key = (code: string, more = {}) =>
    wrapper.find('main').element.dispatchEvent(new KeyboardEvent('keydown', { code, altKey: true, bubbles: true, composed: true, ...more }))

  afterEach(() => {
    wrapper.unmount()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('keeps the path under the code, for one file or more', async () => {
    fakeGithub()
    await open(`/acme/shop/blob/main/${CART}`)
    expect(tabs()).toEqual(['*Cart.php~'])
    expect(wrapper.find('footer h2').text()).toContain('Cart.php')
    expect(wrapper.find('button[aria-label="Close Cart.php"]').exists()).toBe(false)
    await row(COUPON).trigger('click')
    expect(tabs()).toEqual(['*Coupon.php~'])
    await row(CART).trigger('click', { metaKey: true })
    expect(tabs()).toEqual(['Coupon.php~', '*Cart.php'])
    expect(wrapper.find('main h2').exists()).toBe(false)
    expect(wrapper.find('footer h2').text()).toBe('shopappCartCart.php')
    await vi.waitFor(() => expect(wrapper.find('footer').text()).toContain('6 lines'))
    await wrapper.find('footer button[title="Open this folder"]').trigger('click')
    expect(tabs()).toEqual(['*app~', 'Cart.php'])
    expect(wrapper.find('footer').text()).toContain('2 files')
  })

  it('keeps a file that is pressed twice, in the tree or on its tab', async () => {
    fakeGithub()
    await open(`/acme/shop/blob/main/${CART}`)
    await row(CART).trigger('dblclick')
    await row(COUPON).trigger('click')
    expect(tabs()).toEqual(['Cart.php', '*Coupon.php~'])
    await tab('Coupon.php').trigger('click')
    expect(tabs()).toEqual(['Cart.php', '*Coupon.php'])
  })

  it('goes to a tab, and closes one without a step in the history', async () => {
    fakeGithub()
    await open(`/acme/shop/blob/main/${CART}`)
    await row(CART).trigger('dblclick')
    for (const path of [COUPON, USE]) await row(path).trigger('click', { ctrlKey: true })
    expect(tabs()).toEqual(['Cart.php', 'Coupon.php', '*useCart.ts'])
    await tab('Cart.php').trigger('click')
    expect(tabs()[0]).toBe('*Cart.php')
    expect(moves().at(-1)![0].place.path).toBe(CART)
    const before = moves().length
    await wrapper.find('button[aria-label="Close useCart.ts"]').trigger('click')
    expect(moves()).toHaveLength(before)
    await wrapper.find('button[aria-label="Close Cart.php"]').trigger('click')
    expect(moves().at(-1)).toMatchObject([{ place: { path: COUPON } }, { replace: true }])
    expect(tabs()).toEqual(['*Coupon.php'])
    expect(wrapper.find('footer h2').text()).toContain('Coupon.php')
  })

  it('moves between the tabs and closes them with Alt, but not while typing', async () => {
    fakeGithub()
    await open(`/acme/shop/blob/main/${CART}`)
    await row(CART).trigger('dblclick')
    await row(COUPON).trigger('click', { metaKey: true })
    key('Digit1')
    await flushPromises()
    expect(tabs()).toEqual(['*Cart.php', 'Coupon.php'])
    await wrapper.find('aside input').trigger('keydown', { code: 'KeyW', altKey: true })
    key('KeyW', { ctrlKey: true })
    await flushPromises()
    expect(tabs()).toHaveLength(2)
    key('KeyW')
    await flushPromises()
    expect(wrapper.find('footer h2').text()).toContain('Coupon.php')
    key('KeyW')
    await flushPromises()
    expect(wrapper.find('footer h2').text()).toContain('Coupon.php')
  })

  it('says the folder of two files with one name', async () => {
    fakeGithub({ main: { ...SHOP, 'tests/Cart.php': '<?php\n', 'old/Cart/Cart.php': '<?php\n' } })
    await open(`/acme/shop/blob/main/${CART}`)
    await row(CART).trigger('dblclick')
    await row('tests/Cart.php').trigger('click', { metaKey: true })
    expect(tabs()).toEqual(['Cart.phpCart', '*Cart.phptests'])
    await row('old/Cart/Cart.php').trigger('click')
    expect(tabs()).toEqual(['Cart.phpapp/Cart', 'Cart.phptests', '*Cart.phpold/Cart~'])
  })

  it('leaves the other tabs at hand when a branch does not have the file', async () => {
    fakeGithub({ main: SHOP, next: Object.fromEntries(Object.entries(SHOP).filter(([path]) => path !== CART)) })
    await open(`/acme/shop/blob/main/${CART}`)
    await row(CART).trigger('dblclick')
    await row(COUPON).trigger('click')
    await wrapper.setProps({ spot: { page: codeFromPath('/acme/shop/tree/next')!, ref: 'next', place: file(CART) } })
    await vi.waitFor(() => expect(wrapper.find('main').text()).toContain('This file is not on next'))
    expect(tabs()).toEqual(['*Cart.php', 'Coupon.php~'])
  })
})
