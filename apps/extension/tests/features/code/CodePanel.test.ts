import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { codeFromPath } from '@pr-sift/core'
import CodePanel from '../../../src/features/code/CodePanel.vue'
import { forgetCode } from '../../../src/features/code/useCode'
import { SHOP, fakeGithub } from '../../helpers/githubCode'

let wrapper: VueWrapper
// PR Sift's host sits beside the body, which goes inert while a panel covers it.
const open = async (path = '/acme/shop') => {
  wrapper = mount(CodePanel, { props: { spot: { page: codeFromPath(path)! } }, attachTo: document.documentElement })
  await vi.waitFor(() => expect(wrapper.find('[role="status"][aria-label="Loading files"]').exists()).toBe(false))
  await flushPromises()
}
const rows = () => wrapper.findAll('[data-row]').map((r) => r.attributes('data-row'))
const pick = (path: string) => wrapper.find(`[data-row="${path}"] button[title="${path}"]`).trigger('click')
const cards = () => wrapper.findAll('main section').map((s) => s.attributes('data-file'))
const button = (text: string) => wrapper.findAll('button').find((b) => b.text().startsWith(text) || b.attributes('aria-label') === text)!
/** A button in the open Filter menu, which is drawn over the page. */
const inMenu = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="dialog"] button')].find((b) => b.textContent!.trim().startsWith(text))!
const names = () => wrapper.findAll('[data-name]').map((n) => n.attributes('title'))
const results = () => wrapper.find('[aria-label="In other files"], [aria-label="In the code"]').text()
const type = (text: string) => wrapper.find('aside input').setValue(text)

describe('CodePanel', () => {
  beforeEach(() => forgetCode())
  afterEach(() => {
    wrapper?.unmount()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('shows skeletons, then the README with the tree beside it', async () => {
    fakeGithub()
    wrapper = mount(CodePanel, { props: { spot: { page: codeFromPath('/acme/shop')! } }, attachTo: document.body })
    expect(wrapper.findAll('[data-slot="skeleton"]').length).toBeGreaterThan(10)
    expect(wrapper.text()).not.toMatch(/loading/i)
    await vi.waitFor(() => expect(cards()).toEqual(['README.md']))
    await vi.waitFor(() => expect(wrapper.find('main article h1').text()).toBe('Shop'))
    expect(rows()).toContain('app/Cart/Cart.php')
    // The rules that hide files belong to a review. Browsing shows the repository as it is.
    expect(rows()).toContain('package-lock.json')
  })

  it('opens on the file or the folder the page was on', async () => {
    fakeGithub({ main: SHOP, 'feat/cart': SHOP })
    await open('/acme/shop/blob/feat/cart/app/Models/Coupon.php')
    expect(cards()).toEqual(['app/Models/Coupon.php'])
    expect(button('Switch branch, now feat/cart').exists()).toBe(true)
    wrapper.unmount()
    await open('/acme/shop/tree/main/app')
    expect(cards()).toEqual(['app/Cart/Cart.php', 'app/Models/Coupon.php'])
  })

  it('shows a clicked file alone, a clicked folder as a stack, and a folder from the path in the header', async () => {
    fakeGithub()
    await open()
    await pick('app/Cart/Cart.php')
    expect(cards()).toEqual(['app/Cart/Cart.php'])
    await vi.waitFor(() => expect(wrapper.find('footer').text()).toContain('6 lines'))
    const crumbs = () => wrapper.findAll('footer h2 button').map((b) => b.text())
    expect(crumbs()).toEqual(['shop', 'app', 'Cart'])
    await wrapper.findAll('footer h2 button')[1]!.trigger('click')
    expect(cards()).toEqual(['app/Cart/Cart.php', 'app/Models/Coupon.php'])
    expect(wrapper.find('footer h2').text()).toBe('shopapp')
    // A card leaves out the folders that stand over it.
    expect(wrapper.find('main section h2').text()).toBe('CartCart.php')
  })

  it('filters the tree and an open folder like the review does', async () => {
    const { store } = fakeGithub()
    await open()
    await wrapper.find('footer h2 button[title="Show every file"]').trigger('click')
    expect(cards()).toHaveLength(6)
    await button('Filter').trigger('click')
    await vi.waitFor(() => expect(inMenu('.ts')).toBeDefined())
    inMenu('.ts').click()
    await flushPromises()
    expect(cards()).toEqual(['resources/js/useCart.ts'])
    expect(document.body.textContent).toContain('1 of 6 files')
    expect(button('Filter, on').exists()).toBe(true)
    inMenu('Reset filters').click()
    await flushPromises()
    expect(cards()).toHaveLength(6)
    await wrapper.find('[data-row="app"]').trigger('contextmenu')
    expect(rows().some((r) => r!.startsWith('app'))).toBe(false)
    await vi.waitFor(() => expect(store.settings).toMatchObject({ hiddenTypes: ['folder:app'] }))
  })

  it('finds files by name in the one search box, and Enter opens the first one', async () => {
    fakeGithub()
    await open()
    expect(wrapper.find('aside input').attributes('placeholder')).toBe('Search files and code')
    await type('coupon')
    await vi.waitFor(() => expect(names()).toEqual(['app/Models/Coupon.php']))
    expect(wrapper.find('[data-name] mark').text()).toBe('Coupon')
    await wrapper.find('aside input').trigger('keydown', { key: 'Enter' })
    expect(cards()).toEqual(['app/Models/Coupon.php'])
    expect(wrapper.findAll('main mark')).toHaveLength(0)
    await button('Clear search').trigger('click')
    await vi.waitFor(() => expect(names()).toEqual([]))
    expect(wrapper.find('nav[aria-label="Files"]').isVisible()).toBe(true)
  })

  it('walks from the box through the results with the arrow keys, and Escape empties it', async () => {
    fakeGithub()
    await open()
    await type('coupon')
    await vi.waitFor(() => expect(names()).toHaveLength(1))
    const input = wrapper.find<HTMLInputElement>('aside input')
    input.element.focus()
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(wrapper.find('[data-name]').element)
    await wrapper.find('[data-name]').trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(input.element)
    const heard = vi.fn()
    document.addEventListener('keydown', heard)
    await input.trigger('keydown', { key: 'Escape' })
    expect(input.element.value).toBe('')
    expect(heard).not.toHaveBeenCalled()
    await input.trigger('keydown', { key: 'Escape' })
    expect(heard).toHaveBeenCalledOnce()
    document.removeEventListener('keydown', heard)
  })

  it('switches a Markdown file between how it looks and its code, and follows its links here', async () => {
    fakeGithub()
    await open()
    await vi.waitFor(() => expect(wrapper.find('main article').exists()).toBe(true))
    expect(button('Preview').attributes('aria-pressed')).toBe('true')
    await button('Code').trigger('click')
    expect(wrapper.find('main article').exists()).toBe(false)
    await vi.waitFor(() => expect(wrapper.find('main').text()).toContain('# Shop'))
    await button('Preview').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('main article').exists()).toBe(true))
    await wrapper.find('main article a').trigger('click')
    expect(cards()).toEqual(['app/Cart/Cart.php'])
    expect(button('Preview')).toBeUndefined()
  })

  it('tries the preview again when GitHub does not give it', async () => {
    const { override } = fakeGithub({ main: SHOP, unlucky: SHOP })
    override.set('/repos/acme/shop/contents', { ok: false, status: 500, data: null })
    await open('/acme/shop/blob/unlucky/README.md')
    await vi.waitFor(() => expect(wrapper.find('main').text()).toContain('Could not show the preview.'))
    override.clear()
    await button('Try again').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('main article h1').text()).toBe('Shop'))
  })

  it('looks inside the files by itself, and at once with Enter when no file has the name', async () => {
    fakeGithub()
    await open()
    await type('private')
    await wrapper.find('aside input').trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(results()).toContain('1 in 1 file'))
    expect(names()).toEqual([])
    await type('coupon')
    await vi.waitFor(() => expect(results()).toContain('3 in 2 files'), { timeout: 2000 })
  })

  it('finds words inside files and opens the line', async () => {
    fakeGithub()
    await open()
    await type('coupon')
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('3 in 2 files'), { timeout: 2000 })
    await button('5').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-lit]').exists()).toBe(true))
    expect(cards()).toEqual(['app/Cart/Cart.php'])
    expect(wrapper.findAll('main mark').map((m) => m.text())).toEqual(['Coupon', 'Coupon', 'coupon'])
  })

  it('drops a result the open branch does not have, and says which branch GitHub searched', async () => {
    fakeGithub({ main: SHOP, next: { ...SHOP, 'app/Models/Coupon.php': '<?php\n' } })
    await open('/acme/shop/tree/next')
    await type('coupon')
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('2 in 1 file'), { timeout: 2000 })
    expect(wrapper.find('aside').text()).toContain('GitHub searches main only.')
  })

  it('asks for a token before it searches inside files, and reads without one', async () => {
    fakeGithub(undefined, { token: false })
    await open()
    expect(rows()).toContain('app/Cart/Cart.php')
    await type('coupon')
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('Connect GitHub to search inside the files.'), { timeout: 2000 })
  })

  it('waits when GitHub limits the search, then runs it by itself', async () => {
    const { override } = fakeGithub()
    await open()
    override.set('/search', { ok: false, status: 403, retryAt: Date.now() + 100, data: { message: 'API rate limit exceeded' } })
    await type('coupon')
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('10 code searches a minute'), { timeout: 2000 })
    override.clear()
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('3 in 2 files'), { timeout: 3000 })
  })

  it('says so when a repository is empty, or when it cannot be opened', async () => {
    const empty = fakeGithub()
    empty.override.set('/repos/acme/shop/', { ok: false, status: 409, data: { message: 'Git Repository is empty.' } })
    await open()
    expect(wrapper.text()).toContain('This repository is empty')
    wrapper.unmount()
    const missing = fakeGithub(undefined, { page: false })
    missing.override.set('/repos', { ok: false, status: 404, data: { message: 'Not Found' } })
    await open()
    expect(wrapper.text()).toContain('This repository can’t be opened')
    missing.override.clear()
    await button('Try again').trigger('click')
    await vi.waitFor(() => expect(cards()).toEqual(['README.md']))
  })

  it('goes back to the same file when it is opened again on the same page', async () => {
    fakeGithub()
    await open()
    await pick('tests/CartTest.php')
    wrapper.unmount()
    wrapper = mount(CodePanel, { props: { spot: { page: codeFromPath('/acme/shop')! } }, attachTo: document.body })
    await vi.waitFor(() => expect(cards()).toEqual(['tests/CartTest.php']))
  })
  it('says where it went, and goes where it is told without saying so', async () => {
    fakeGithub({ main: SHOP, next: { ...SHOP, 'docs/new.md': '# New' } })
    await open()
    const moved = () => (wrapper.emitted('moved') ?? []).map(([spot]) => spot as { ref: string; place: { path: string } })
    expect(moved()).toEqual([])
    await pick('app/Cart/Cart.php')
    expect(moved()).toMatchObject([{ ref: 'main', place: { kind: 'file', path: 'app/Cart/Cart.php' } }])

    const page = codeFromPath('/acme/shop')!
    await wrapper.setProps({ spot: { page, ref: 'main', place: { kind: 'folder', path: 'app' } } })
    expect(cards()).toEqual(['app/Cart/Cart.php', 'app/Models/Coupon.php'])
    await wrapper.setProps({ spot: { page, ref: 'next', place: { kind: 'file', path: 'docs/new.md' } } })
    await vi.waitFor(() => expect(cards()).toEqual(['docs/new.md']))
    expect(button('Switch branch, now next').exists()).toBe(true)
    await wrapper.setProps({ spot: { page: codeFromPath('/acme/shop/blob/main/tests/CartTest.php')! } })
    await vi.waitFor(() => expect(cards()).toEqual(['tests/CartTest.php']))
    expect(moved()).toHaveLength(1)
  })
})
