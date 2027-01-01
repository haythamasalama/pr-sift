import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { codeFromPath } from '@pr-sift/core'
import CodePanel from '../../../src/features/code/CodePanel.vue'
import { forgetCode } from '../../../src/features/code/useCode'
import { fakeGithub } from '../../helpers/githubCode'

const CART = `<?php
namespace App\\Cart;
use App\\Models\\Coupon;
final class Cart
{
    public function apply(Coupon $coupon): self
    {
        return $this->total() ? $this->apply($coupon) : $this;
    }
    public function total(): int
    {
        return strlen('coupon');
    }
}
`
const SHOP = {
  'app/Cart/Cart.php': CART,
  'app/Http/CartController.php': '<?php\nuse App\\Cart\\Cart;\nclass CartController\n{\n    $cart->apply($coupon);\n}\n',
  'app/Models/Order.php': '<?php\nclass Order\n{\n    public function total(): int\n    {\n    }\n}\n',
  'tests/CartTest.php': '<?php\n$cart->apply($a);\n$cart->apply($b);\n',
  'README.md': '# Shop\n',
}
const CART_PATH = 'app/Cart/Cart.php'
const CONTROLLER = 'app/Http/CartController.php'

let wrapper: VueWrapper
const open = async (path = `/acme/shop/blob/main/${CART_PATH}`) => {
  wrapper = mount(CodePanel, { props: { spot: { page: codeFromPath(path)! } }, attachTo: document.documentElement })
  await vi.waitFor(() => expect(wrapper.find('[data-symbol], main article, main section + section').exists()).toBe(true))
  await flushPromises()
}
const file = () => wrapper.find('main section').attributes('data-file')
const symbol = (at: string) => wrapper.find(`[data-at="${at}"]`)
const find = () => wrapper.find<HTMLInputElement>('[data-find]')
const bar = () => wrapper.find('[role="search"], [role="group"][aria-label^="Uses of"]')
const button = (label: string) => wrapper.find(`main button[aria-label="${label}"]`)
const now = () => wrapper.findAll('main mark[data-now]').map((m) => m.text())
const lit = () => wrapper.find('[data-lit]').exists()
const card = () => document.querySelector<HTMLElement>('[role="dialog"]')
const cardLines = () => [...card()!.querySelectorAll('button')].map((b) => b.textContent!.trim())
const press = async (at: string, init = {}) => {
  await symbol(at).trigger('click', init)
  await flushPromises()
}
const inCard = async (text: string) => {
  ;[...card()!.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!.click()
  await flushPromises()
}
const settled = () => vi.waitFor(() => expect(card()!.querySelector('[role="status"]')).toBeNull())
const key = (init: KeyboardEventInit, target: EventTarget = document.body) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, composed: true, ...init })
  target.dispatchEvent(event)
  return event
}

describe('finding in the open file', () => {
  beforeEach(() => forgetCode())
  afterEach(() => {
    wrapper?.unmount()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('opens with Cmd+F on any keyboard layout, walks the matches round, and closes with Escape', async () => {
    fakeGithub({ main: SHOP })
    await open()
    expect(key({ key: 'ب', code: 'KeyF', metaKey: true }).defaultPrevented).toBe(true)
    await flushPromises()
    expect(document.activeElement).toBe(find().element)
    // Pressed again in the box, it is the browser's own.
    expect(key({ key: 'f', code: 'KeyF', metaKey: true }, find().element).defaultPrevented).toBe(false)
    await find().setValue('coupon')
    expect(bar().text()).toBe('1 of 5')
    expect(now()).toEqual(['Coupon'])
    expect(wrapper.findAll('main mark')).toHaveLength(5)
    await find().trigger('keydown', { key: 'Enter' })
    expect(bar().text()).toBe('2 of 5')
    await find().trigger('keydown', { key: 'Enter', shiftKey: true })
    await button('Previous match').trigger('click')
    expect(bar().text()).toBe('5 of 5')
    await button('Next match').trigger('click')
    expect(bar().text()).toBe('1 of 5')
    await find().setValue('nothing like it')
    expect(bar().text()).toBe('No results')
    await find().trigger('keydown', { key: 'Escape' })
    expect(bar().exists()).toBe(false)
    expect(wrapper.findAll('main mark')).toHaveLength(0)
  })

  it('leaves Cmd+F to the browser while there is no file to look in, or another tab is on screen', async () => {
    fakeGithub({ main: SHOP })
    await open('/acme/shop/tree/main/app')
    expect(key({ code: 'KeyF', ctrlKey: true }).defaultPrevented).toBe(false)
    wrapper.unmount()
    await open()
    await wrapper.setProps({ active: false })
    expect(key({ code: 'KeyF', ctrlKey: true }).defaultPrevented).toBe(false)
  })

  it('shows the code of a Markdown file to look in it', async () => {
    fakeGithub({ main: SHOP })
    await open('/acme/shop')
    await vi.waitFor(() => expect(button('Find in this file').exists()).toBe(true))
    await button('Find in this file').trigger('click')
    await find().setValue('shop')
    await vi.waitFor(() => expect(now()).toEqual(['Shop']))
  })

  it('lists the open file first in the one search box, without asking GitHub, and other files after it', async () => {
    const { asked } = fakeGithub({ main: SHOP })
    await open()
    await wrapper.find('aside input').setValue('apply')
    const here = () => wrapper.find('[aria-label="In this file"]')
    await vi.waitFor(() => expect(here().findAll('button')).toHaveLength(2))
    expect(asked.some((path) => path.startsWith('/search'))).toBe(false)
    await here().findAll('button')[1]!.trigger('click')
    expect(bar().text()).toBe('2 of 2')
    expect(here().findAll('button')[1]!.classes()).toContain('ps-chosen')
    expect(button('Back').exists()).toBe(false)

    const others = wrapper.find('[aria-label="In other files"]')
    await vi.waitFor(() => expect(others.text()).toContain('3 in 2 files'), { timeout: 2000 })
    expect(others.text()).not.toContain('Cart.phpapp/Cart')
    await others
      .findAll('button')
      .find((b) => b.text().startsWith('3'))!
      .trigger('click')
    await vi.waitFor(() => expect(bar().text()).toBe('2 of 2'))
    expect(file()).toBe('tests/CartTest.php')
    expect(button('Back').attributes('title')).toBe('Back to Cart.php')
  })
})

describe('going to a function', () => {
  beforeEach(() => forgetCode())
  afterEach(() => {
    wrapper?.unmount()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('shows where it is defined and used, walks the uses across files, and goes back', async () => {
    fakeGithub({ main: SHOP })
    await open(`/acme/shop/blob/main/${CONTROLLER}`)
    await press('5:11')
    await settled()
    expect(card()!.getAttribute('aria-label')).toBe('apply')
    expect(card()!.textContent).toMatch(/Defined in.*Cart\.php.*Used\s*4\s*in 3 files/s)
    expect(cardLines()).toContain('6public function apply(Coupon $coupon): self')
    expect(card()!.querySelectorAll('.ps-chosen')).toHaveLength(1)
    expect(wrapper.findAll('main mark[data-same]').map((m) => m.text())).toEqual(['apply'])

    await inCard('apply($a)')
    await vi.waitFor(() => expect(now()).toEqual(['apply']))
    expect(file()).toBe('tests/CartTest.php')
    expect(bar().text()).toBe('apply3 of 4')
    expect(lit()).toBe(true)
    await button('Next use').trigger('click')
    expect(bar().text()).toBe('apply4 of 4')
    await button('Next use').trigger('click')
    expect(file()).toBe(CART_PATH)
    expect(bar().text()).toBe('apply1 of 4')
    // Walking on takes the place of the step before it, so Back in the browser leaves the walk at once.
    expect(wrapper.emitted('moved')!.map(([, how]) => (how as { replace?: boolean }).replace)).toEqual([false, true, true])

    await button('Back').trigger('click')
    expect(file()).toBe(CONTROLLER)
    expect(bar().exists()).toBe(false)
    expect(button('Back').exists()).toBe(false)
    await vi.waitFor(() => expect(lit()).toBe(true))
  })

  it('closes on a second press of the same name, and ignores a double click', async () => {
    fakeGithub({ main: SHOP })
    await open()
    await press('8:22')
    expect(card()).not.toBeNull()
    await press('8:22', { detail: 2 })
    expect(card()).not.toBeNull()
    await press('8:22')
    await vi.waitFor(() => expect(card()).toBeNull())
  })

  it('goes straight to the definition with Cmd, and asks when there are two', async () => {
    fakeGithub({ main: SHOP })
    await open(`/acme/shop/blob/main/${CONTROLLER}`)
    await press('5:11', { metaKey: true })
    await vi.waitFor(() => expect(file()).toBe(CART_PATH))
    await vi.waitFor(() => expect(card()).toBeNull())
    expect(wrapper.emitted('moved')!.at(-1)![0]).toMatchObject({ place: { line: 6 } })
    await press('8:22', { metaKey: true })
    await settled()
    expect(file()).toBe(CART_PATH)
    expect(cardLines()).toEqual(expect.arrayContaining(['10public function total(): int', '4public function total(): int']))
  })

  it('says when a function is not from this repository', async () => {
    fakeGithub({ main: SHOP })
    await open()
    await press('12:15')
    await settled()
    expect(card()!.textContent).toContain('Defined outside this repository.')
  })

  it('still knows the open file without a token', async () => {
    fakeGithub({ main: SHOP }, { token: false })
    await open()
    await press('6:20')
    await vi.waitFor(() => expect(card()!.textContent).toContain('Connect GitHub to look in the other files.'))
    expect(card()!.textContent).not.toContain('Defined')
    expect(cardLines()[1]).toContain('$this->apply($coupon)')
  })

  it('opens from a file in a folder too, and the arrow leads back to the folder', async () => {
    fakeGithub({ main: SHOP })
    wrapper = mount(CodePanel, { props: { spot: { page: codeFromPath('/acme/shop/tree/main/app')! } }, attachTo: document.documentElement })
    await vi.waitFor(() => expect(wrapper.findAll('main section').length).toBeGreaterThan(1))
    const { default: CodeStack } = await import('../../../src/features/code/CodeStack.vue')
    wrapper.findComponent(CodeStack).vm.$emit('pick', CONTROLLER, { name: 'apply', line: 5, col: 11, direct: true })
    await vi.waitFor(() => expect(button('Back').exists()).toBe(true))
    expect(file()).toBe(CART_PATH)
    expect(button('Back').attributes('title')).toBe('Back to app')
  })

  it('keeps the file a jump came from open, and only that one', async () => {
    sessionStorage.clear()
    fakeGithub({ main: SHOP })
    await open()
    await press('6:20')
    await settled()
    await inCard('$cart->apply($coupon)')
    const tabs = () => wrapper.findAll('nav[aria-label="Open files"] button[title]:not([aria-label])')
    await vi.waitFor(() => expect(tabs().map((tab) => tab.text())).toEqual(['Cart.php', 'CartController.php']))
    expect(tabs().map((tab) => tab.attributes('data-kept'))).toEqual(['true', undefined])
  })
})
