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
  const start = (repo = 'shop') => useFileTabs({ owner: 'acme', repo })
  type Tabs = ReturnType<typeof start>
  /** Each half as its tabs: `*` on screen, `~` only for a look, `@` in front of the half in use. */
  const paths = (tabs: Tabs) =>
    tabs.halves.value.map(
      (half) =>
        (half.id === tabs.now.value ? '@' : '') +
        half.tabs.map((tab) => (tab.path === half.place.path ? '*' : '') + tab.path + (tab.kept ? '' : '~')).join(' '),
    )
  const withTabs = (...names: string[]) => {
    const tabs = start()
    for (const name of names) tabs.keep(file(name))
    tabs.show(file(names[0]!))
    return tabs
  }

  it('gives a file that is only looked at the place of the one before it', () => {
    const tabs = start()
    tabs.show(file('a'))
    tabs.show(file('b'))
    expect(paths(tabs)).toEqual(['@*b~'])
    tabs.keep(file('b'))
    tabs.show(file('c'))
    tabs.keep(file('d'))
    tabs.show(file('e'))
    tabs.show(file('b'))
    expect(paths(tabs)).toEqual(['@*b e~ d'])
  })

  it('goes on with the tab beside a closed one, and never closes the last', () => {
    const tabs = withTabs('a', 'b', 'c')
    tabs.show(file('b'))
    tabs.take(file('b'), 0)
    expect(paths(tabs)).toEqual(['@a *c'])
    tabs.take(file('c'), 0)
    tabs.take(file('a'), 0)
    expect(paths(tabs)).toEqual(['@*a'])
  })

  it('puts a tab on a side of its own, and the only tab on both', () => {
    const tabs = withTabs('a', 'b', 'c')
    tabs.split(file('b'), 'right')
    expect(paths(tabs)).toEqual(['*a c', '@*b'])
    const alone = start('other')
    alone.show(file('a'))
    alone.split(file('a'), 'left')
    expect(paths(alone)).toEqual(['@*a', '*a~'])
  })

  it('moves a tab in its row and to the other one, which ends with its last tab', () => {
    const tabs = withTabs('a', 'b', 'c')
    tabs.move(file('c'), 0, 0, 0)
    expect(paths(tabs)).toEqual(['@*c a b'])
    tabs.move(file('c'), 0, 0, 2)
    expect(paths(tabs)).toEqual(['@a *c b'])
    tabs.split(file('c'), 'right')
    const right = tabs.now.value
    tabs.move(file('a'), 0, right, 0)
    expect(paths(tabs)).toEqual(['*b', '@*a c'])
    tabs.move(file('b'), 0, right)
    expect(paths(tabs)).toEqual(['@a c *b'])
  })

  it('takes the tabs of a closed half into the other', () => {
    const tabs = withTabs('a', 'b', 'c')
    tabs.split(file('b'), 'left')
    tabs.show(file('a'))
    tabs.join(tabs.now.value)
    expect(paths(tabs)).toEqual(['@*a c b'])
  })

  it('comes back after a reload, for its own repository, and reads nothing it did not write', () => {
    const tabs = withTabs('a', 'b')
    tabs.split(file('b'), 'right')
    expect(paths(start())).toEqual(['*a', '@*b'])
    expect(paths(start('other'))).toEqual(['@'])
    for (const broken of ['{', '[null]', '{"halves":3}', '{"halves":[{"tabs":[null,{"kind":"file"}]}]}']) {
      sessionStorage.setItem('pr-sift:files:acme/shop', broken)
      expect(paths(start())).toEqual(['@'])
    }
  })

  it('lets the oldest tab go when there are too many', () => {
    const tabs = start()
    for (let i = 0; i < 25; i++) tabs.keep(file(`f${i}`))
    expect(tabs.half().tabs).toHaveLength(20)
    expect(tabs.half().tabs.at(-1)!.path).toBe('f24')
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

  /** The tabs of each half, from left to right. */
  const halves = () =>
    wrapper.findAll('nav[aria-label="Open files"]').map((nav) =>
      nav
        .findAll('button[title]:not([aria-label])')
        .map((t) => (t.attributes('aria-current') ? '*' : '') + t.text())
        .join(' '),
    )
  const press = (name: string) => wrapper.find(`button[aria-label="${name}"]`).trigger('click')

  it('splits with the button, opens with Alt on the other side, and joins again without losing a tab', async () => {
    fakeGithub()
    await open(`/acme/shop/blob/main/${CART}`)
    await press('Split right')
    expect(halves()).toEqual(['*Cart.php', '*Cart.php'])
    await row(COUPON).trigger('click', { metaKey: true })
    expect(halves()).toEqual(['*Cart.php', 'Cart.php *Coupon.php'])
    await row(USE).trigger('click', { altKey: true })
    expect(halves()).toEqual(['Cart.php *useCart.ts', 'Cart.php *Coupon.php'])
    // The address follows the half in use.
    expect(moves().at(-1)![0].place.path).toBe(USE)
    const before = moves().length
    await wrapper.findAll('main')[1]!.trigger('pointerdown')
    expect(moves()).toHaveLength(before + 1)
    expect(moves().at(-1)).toMatchObject([{ place: { path: COUPON } }, { replace: true }])
    await wrapper.findAll('button[aria-label="Close this side"]')[1]!.trigger('click')
    expect(halves()).toEqual(['Cart.php *useCart.ts Coupon.php'])
    expect(moves().at(-1)).toMatchObject([{ place: { path: USE } }, { replace: true }])
  })

  it('goes back to one half with the last tab of the other', async () => {
    fakeGithub()
    await open(`/acme/shop/blob/main/${CART}`)
    await press('Split right')
    key('KeyW')
    await flushPromises()
    expect(halves()).toEqual(['*Cart.php'])
    expect(wrapper.find('[role="separator"][aria-label="Resize the two sides"]').exists()).toBe(false)
  })

  it('shows what differs between the two files, and nothing of it before it is asked for', async () => {
    fakeGithub({ main: { 'app/a.ts': 'one\ntwo\nthree\n', 'app/b.ts': 'one\nthree\nfour\nfive\n' } })
    await open('/acme/shop/blob/main/app/a.ts')
    await row('app/b.ts').trigger('click', { altKey: true })
    const button = () => wrapper.findAll('footer button').find((b) => b.text() === 'Show differences')
    await vi.waitFor(() => expect(button()).toBeDefined())
    const bands = () => wrapper.findAll('main').map((main) => main.findAll('[data-band]').map((band) => band.attributes('data-band')))
    expect(bands()).toEqual([[], []])
    await button()!.trigger('click')
    expect(bands()).toEqual([
      ['changed', 'gap'],
      ['changed', 'gap'],
    ])
    await button()!.trigger('click')
    expect(bands()).toEqual([[], []])
  })

  it('draws only the lines near the screen in full', async () => {
    const long = Array.from({ length: 1000 }, (_, i) => `run${i}()`).join('\n')
    fakeGithub({ main: { 'app/long.ts': long } })
    await open('/acme/shop/blob/main/app/long.ts')
    await vi.waitFor(() => expect(wrapper.find('main [data-symbol]').exists()).toBe(true))
    expect(wrapper.findAll('main [data-symbol]')).toHaveLength(200)
    // The rest is there as text, for the browser's own search and for copying.
    expect(wrapper.find('main').text()).toContain('run999()')
  })
})
