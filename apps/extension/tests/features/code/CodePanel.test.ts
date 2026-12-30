import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { codeFromPath } from '@pr-sift/core'
import CodePanel from '../../../src/features/code/CodePanel.vue'
import { forgetCode } from '../../../src/features/code/useCode'
import { SHOP, fakeGithub } from '../../helpers/githubCode'

let wrapper: VueWrapper
const open = async (path = '/acme/shop') => {
  wrapper = mount(CodePanel, { props: { page: codeFromPath(path)! }, attachTo: document.body })
  await vi.waitFor(() => expect(wrapper.find('[role="status"][aria-label="Loading files"]').exists()).toBe(false))
  await flushPromises()
}
const rows = () => wrapper.findAll('[data-row]').map((r) => r.attributes('data-row'))
const pick = (path: string) => wrapper.find(`[data-row="${path}"] button[title="${path}"]`).trigger('click')
const cards = () => wrapper.findAll('main section').map((s) => s.attributes('data-file'))
const button = (text: string) => wrapper.findAll('button').find((b) => b.text().startsWith(text) || b.attributes('aria-label') === text)!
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
    wrapper = mount(CodePanel, { props: { page: codeFromPath('/acme/shop')! }, attachTo: document.body })
    expect(wrapper.findAll('[data-slot="skeleton"]').length).toBeGreaterThan(10)
    expect(wrapper.text()).not.toMatch(/loading/i)
    await vi.waitFor(() => expect(cards()).toEqual(['README.md']))
    await vi.waitFor(() => expect(wrapper.find('main article h1').text()).toBe('Shop'))
    expect(wrapper.find('h1').text()).toBe('acme/shop')
    expect(wrapper.find('header').text()).toContain('6 files')
    expect(rows()).toContain('app/Cart/Cart.php')
    expect(rows()).not.toContain('package-lock.json')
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
    await vi.waitFor(() => expect(wrapper.find('main').text()).toContain('6 lines'))
    await wrapper.find('main h2 button').trigger('click')
    expect(cards()).toEqual(['app/Cart/Cart.php', 'app/Models/Coupon.php'])
    expect(wrapper.find('main h2').text()).toBe('app')
  })

  it('filters the tree and an open folder like the review does', async () => {
    const { store } = fakeGithub()
    await open()
    await button('All folders').trigger('click')
    expect(cards()).toHaveLength(5)
    await button('.ts').trigger('click')
    expect(cards()).toEqual(['resources/js/useCart.ts'])
    expect(button('All folders').text()).toContain('1/6')
    await button('Reset filters').trigger('click')
    await wrapper.find('[data-row="app"]').trigger('contextmenu')
    expect(rows().some((r) => r!.startsWith('app'))).toBe(false)
    await vi.waitFor(() => expect(store.settings).toMatchObject({ hiddenTypes: ['folder:app'] }))
  })

  it('finds a file by name, and Enter opens the first one', async () => {
    fakeGithub()
    await open()
    await type('coupon')
    await vi.waitFor(() => expect(rows()).toEqual(['app/Models', 'app/Models/Coupon.php']))
    await wrapper.find('aside input').trigger('keydown', { key: 'Enter' })
    expect(cards()).toEqual(['app/Models/Coupon.php'])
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

  it('offers to look inside the files when no file has the name', async () => {
    fakeGithub()
    await open()
    expect(wrapper.find('aside input').attributes('placeholder')).toBe('Find a file')
    await type('private')
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('No file with this name.'))
    await button('Search for it in the code').trigger('click')
    expect(wrapper.find('aside input').attributes('placeholder')).toBe('Search in every file')
    expect((wrapper.find('aside input').element as HTMLInputElement).value).toBe('private')
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('1 result in 1 file'))
  })

  it('finds words inside files and opens the line', async () => {
    fakeGithub()
    await open()
    await button('Search').trigger('click')
    await type('coupon')
    await wrapper.find('aside input').trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('3 results in 2 files'))
    await button('5').trigger('click')
    await vi.waitFor(() => expect(wrapper.find('[data-lit]').exists()).toBe(true))
    expect(cards()).toEqual(['app/Cart/Cart.php'])
    expect(wrapper.findAll('main mark').map((m) => m.text())).toEqual(['Coupon', 'Coupon', 'coupon'])
  })

  it('drops a result the open branch does not have, and says which branch GitHub searched', async () => {
    fakeGithub({ main: SHOP, next: { ...SHOP, 'app/Models/Coupon.php': '<?php\n' } })
    await open('/acme/shop/tree/next')
    await button('Search').trigger('click')
    await type('coupon')
    await wrapper.find('aside input').trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('2 results in 1 file'))
    expect(wrapper.find('aside').text()).toContain('GitHub searches main only.')
  })

  it('asks for a token before it searches inside files, and reads without one', async () => {
    fakeGithub(undefined, { token: false })
    await open()
    expect(wrapper.find('header').text()).toContain('6 files')
    await button('Search').trigger('click')
    await type('coupon')
    await wrapper.find('aside input').trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('Connect GitHub to search inside the files.'))
  })

  it('waits when GitHub limits the search, then runs it by itself', async () => {
    const { override } = fakeGithub()
    await open()
    override.set('/search', { ok: false, status: 403, retryAt: Date.now() + 100, data: { message: 'API rate limit exceeded' } })
    await button('Search').trigger('click')
    await type('coupon')
    await wrapper.find('aside input').trigger('keydown', { key: 'Enter' })
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('10 code searches a minute'))
    override.clear()
    await vi.waitFor(() => expect(wrapper.find('aside').text()).toContain('3 results in 2 files'), { timeout: 3000 })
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
    wrapper = mount(CodePanel, { props: { page: codeFromPath('/acme/shop')! }, attachTo: document.body })
    await vi.waitFor(() => expect(cards()).toEqual(['tests/CartTest.php']))
  })
})
