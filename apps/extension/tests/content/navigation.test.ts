import { enableAutoUnmount, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pullItem } from '@pr-sift/core/testing'
import App from '../../src/content/App.vue'
import { forgetCode } from '../../src/features/code/useCode'
import { SHOP, fakeGithub } from '../helpers/githubCode'
import { githubPulls } from '../helpers/githubPulls'

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
const address = () => location.pathname + location.search + location.hash
/** The tab on screen, by the start of its name. */
const tab = (wrapper: VueWrapper) => wrapper.find('nav[aria-label="PR Sift"] [aria-current="page"]')
const tabs = (wrapper: VueWrapper) => wrapper.findAll('nav[aria-label="PR Sift"] a')
const pickTab = (wrapper: VueWrapper, name: string) =>
  tabs(wrapper)
    .find((a) => (a.attributes('aria-label') ?? a.text()).startsWith(name))!
    .trigger('click')
const launcher = (wrapper: VueWrapper) => wrapper.findAll('button').find((b) => b.text().includes('PR Sift'))
const pickFile = (wrapper: VueWrapper, path: string) => wrapper.find(`[data-row="${path}"] button[title="${path}"]`).trigger('click')
const file = (wrapper: VueWrapper) => wrapper.find('main section[data-file]').attributes('data-file')
const shown = (wrapper: VueWrapper, selector: string) => {
  const found = wrapper.find(selector)
  return found.exists() && found.isVisible()
}

/** Opens the menu of looks. Gives back one of its choices by its name and its group. */
async function openLooks(wrapper: VueWrapper) {
  await wrapper.get('[aria-label="Appearance"]').trigger('keydown', { key: 'Enter' })
  await vi.waitFor(() => expect(wrapper.find('[role="menu"]').exists()).toBe(true))
  return (name: string, group: string) =>
    wrapper
      .findAll('[role="menu"] [role="group"]')
      .find((g) => g.attributes('aria-label') === group)!
      .findAll('[role="menuitemradio"]')
      .find((i) => i.text().endsWith(name))!
}

/** Moves the tabs. Their menu's button goes with them, so the menu closes by itself. */
async function moveTabs(wrapper: VueWrapper, place: string) {
  const looks = await openLooks(wrapper)
  await looks(place, 'Tabs').trigger('click')
  await flushPromises()
  expect(wrapper.find('[role="menu"]').exists()).toBe(false)
}

/** Opens PR Sift from its button on a page of acme/shop, which has two pull requests. */
async function openOn(path: string, settings = {}) {
  const pulls = githubPulls([pullItem(1, { title: 'Cart drawer', waiting: true }), pullItem(2, { title: 'Coupons' })])
  const github = fakeGithub(
    { main: SHOP, next: SHOP },
    { first: (m) => ('path' in m && m.path === '/graphql' ? pulls.respond(m) : undefined) },
  )
  github.store.settings = settings
  history.pushState(null, '', path)
  const wrapper = mount(App, { attachTo: document.documentElement })
  await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
  await launcher(wrapper)!.trigger('click')
  await flushPromises()
  return { wrapper, ...github }
}

describe('Moving between tabs', () => {
  beforeEach(() => {
    forgetCode()
    sessionStorage.clear()
  })
  afterEach(async () => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    await wait(5)
  })
  // Runs before the hook above, which takes Chrome away.
  enableAutoUnmount(afterEach)

  it('goes from the code to the list to a review and back, each with GitHub’s own address', async () => {
    const { wrapper } = await openOn('/acme/shop?tab=readme')
    await vi.waitFor(() => expect(file(wrapper)).toBe('README.md'))
    expect(tab(wrapper).text()).toBe('Code')
    expect(address()).toBe('/acme/shop?tab=readme')

    await pickFile(wrapper, 'app/Cart/Cart.php')
    expect(address()).toBe('/acme/shop/blob/main/app/Cart/Cart.php')
    await pickTab(wrapper, 'Pull requests')
    expect(address()).toBe('/acme/shop/pulls')
    await vi.waitFor(() => expect(wrapper.find('li a').exists()).toBe(true))
    expect(tab(wrapper).text()).toBe('Pull requests2')
    await wrapper.get('li a').trigger('click')
    expect(address()).toBe('/acme/shop/pull/1')
    expect(tab(wrapper).attributes('aria-label')).toBe('#1 Cart drawer')

    // Longer than the check for a page change, which must not take these for pages GitHub opened.
    await wait(900)
    expect(tab(wrapper).attributes('aria-label')).toBe('#1 Cart drawer')

    history.back()
    await vi.waitFor(() => expect(tab(wrapper).text()).toBe('Pull requests2'))
    history.back()
    await vi.waitFor(() => expect(tab(wrapper).text()).toBe('Code'))
    expect(file(wrapper)).toBe('app/Cart/Cart.php')
    history.back()
    await vi.waitFor(() => expect(file(wrapper)).toBe('README.md'))
    expect(address()).toBe('/acme/shop?tab=readme')
    expect(launcher(wrapper)).toBeUndefined()
    history.forward()
    await vi.waitFor(() => expect(file(wrapper)).toBe('app/Cart/Cart.php'))
  })

  it('goes back to GitHub’s own address when it closes, and Forward opens it again', async () => {
    const { wrapper } = await openOn('/acme/shop/pulls?q=is%3Aopen')
    await vi.waitFor(() => expect(wrapper.find('li a').exists()).toBe(true))
    await wrapper.get('li a').trigger('click')
    await pickTab(wrapper, 'Code')
    await vi.waitFor(() => expect(file(wrapper)).toBe('README.md'))
    expect(address()).toBe('/acme/shop')
    await wrapper.get('[aria-label="Close"]').trigger('click')
    await vi.waitFor(() => expect(address()).toBe('/acme/shop/pulls?q=is%3Aopen'))
    expect(launcher(wrapper)).toBeDefined()
    history.forward()
    await vi.waitFor(() => expect(tab(wrapper).attributes('aria-label')).toBe('#1 Cart drawer'))
  })

  it('steps out with Escape: from a review to the list, then out', async () => {
    const { wrapper } = await openOn('/acme/shop/pulls')
    await vi.waitFor(() => expect(wrapper.find('li a').exists()).toBe(true))
    await wrapper.get('li a').trigger('click')
    const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    escape()
    await vi.waitFor(() => expect(tab(wrapper).text()).toBe('Pull requests2'))
    escape()
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    expect(address()).toBe('/acme/shop/pulls')
  })

  it('marks a tab at once, and lets the last press win over the page that follows it', async () => {
    const { wrapper } = await openOn('/acme/shop/pulls')
    await vi.waitFor(() => expect(wrapper.find('li a').exists()).toBe(true))
    await wait(40)
    void pickTab(wrapper, 'Code')
    await wrapper.vm.$nextTick()
    expect(tab(wrapper).text()).toBe('Code')
    expect(wrapper.get('li a').isVisible()).toBe(true)
    await pickTab(wrapper, 'Pull requests')
    expect(tab(wrapper).text()).toBe('Pull requests2')
    await wait(40)
    expect(wrapper.get('li a').isVisible()).toBe(true)
    await pickTab(wrapper, 'Code')
    await vi.waitFor(() => expect(wrapper.get('li a').isVisible()).toBe(false))
  })

  it('walks the list with Previous and Next in one tab, one step away from the list', async () => {
    const { wrapper } = await openOn('/acme/shop/pulls')
    await vi.waitFor(() => expect(wrapper.find('li a').exists()).toBe(true))
    await wrapper.get('li a').trigger('click')
    await wrapper.get('[aria-label="Next pull request"]').trigger('click')
    expect(address()).toBe('/acme/shop/pull/2')
    expect(
      tabs(wrapper)
        .map((a) => a.attributes('aria-label'))
        .filter(Boolean),
    ).toEqual(['#2 Coupons'])
    history.back()
    await vi.waitFor(() => expect(tab(wrapper).text()).toBe('Pull requests2'))
  })

  it('keeps a tab as it was left, and asks nothing of GitHub for the ones behind', async () => {
    const { wrapper } = await openOn('/acme/shop/pulls')
    await vi.waitFor(() => expect(wrapper.find('li a').exists()).toBe(true))
    await wrapper.get('[aria-label="Search pull requests"]').setValue('coupons')
    await pickTab(wrapper, 'Code')
    await vi.waitFor(() => expect(file(wrapper)).toBe('README.md'))
    await vi.waitFor(() => expect(shown(wrapper, 'li a')).toBe(false))
    await pickTab(wrapper, 'Pull requests')
    await vi.waitFor(() => expect(shown(wrapper, 'li a')).toBe(true))
    expect(wrapper.get<HTMLInputElement>('[aria-label="Search pull requests"]').element.value).toBe('coupons')
  })

  it('closes a review tab for the one beside it, and remembers the open ones when the page reloads', async () => {
    const { wrapper } = await openOn('/acme/shop/pulls')
    await vi.waitFor(() => expect(wrapper.findAll('li a')).toHaveLength(2))
    await wrapper.findAll('li a')[0]!.trigger('click')
    await pickTab(wrapper, 'Pull requests')
    await wrapper.findAll('li a')[1]!.trigger('click')
    expect(tab(wrapper).attributes('aria-label')).toBe('#2 Coupons')
    await wrapper.get('[aria-label="Close #2"]').trigger('click')
    expect(tab(wrapper).attributes('aria-label')).toBe('#1 Cart drawer')
    wrapper.unmount()

    // The reload is of the address PR Sift gave the review, so it is GitHub's own page now.
    expect(address()).toBe('/acme/shop/pull/1')
    const again = mount(App, { attachTo: document.documentElement })
    await vi.waitFor(() => expect(launcher(again)).toBeDefined())
    expect(history.state).toBeNull()
    await launcher(again)!.trigger('click')
    expect(tab(again).attributes('aria-label')).toBe('#1 Cart drawer')
    await again.get('[aria-label="Close #1"]').trigger('click')
    expect(tab(again).text()).toContain('Pull requests')
    again.unmount()
  })

  it('puts the tabs on the side with the files under them, and hides the whole column with one button', async () => {
    const { wrapper, store } = await openOn('/acme/shop')
    await vi.waitFor(() => expect(file(wrapper)).toBe('README.md'))
    await moveTabs(wrapper, 'Sidebar')
    expect((store.settings as { tabPlace: string }).tabPlace).toBe('side')
    // The list was never opened, and its tab has the number all the same.
    expect(tabs(wrapper).map((a) => a.text())).toEqual(['Code', 'Pull requests2'])
    const column = wrapper.get('header')
    expect(column.find('[placeholder="Search files and code"]').exists()).toBe(true)
    expect(column.find('[data-row="app"]').exists()).toBe(true)
    expect(wrapper.findAll('[aria-label="Close"]')).toHaveLength(1)

    await wrapper.get('[aria-label="Hide sidebar"]').trigger('click')
    expect(column.isVisible()).toBe(false)
    expect(wrapper.findAll('[aria-label="Close"]')).toHaveLength(1)
    await wrapper.get('[aria-label="Show sidebar"]').trigger('click')
    expect(column.isVisible()).toBe(true)

    await moveTabs(wrapper, 'Top bar')
    expect(wrapper.get('header').find('[placeholder="Search files and code"]').exists()).toBe(false)
    expect(shown(wrapper, '[placeholder="Search files and code"]')).toBe(true)
  })

  it('writes the number on every review’s tab, and the title on the one on screen', async () => {
    const { wrapper } = await openOn('/acme/shop/pulls')
    await vi.waitFor(() => expect(wrapper.findAll('li a')).toHaveLength(2))
    await wrapper.findAll('li a')[0]!.trigger('click')
    await pickTab(wrapper, 'Pull requests')
    await wrapper.findAll('li a')[1]!.trigger('click')
    const reviews = () =>
      tabs(wrapper)
        .slice(2)
        .map((a) => a.text())
    expect(reviews()).toEqual(['#1', '#2Coupons'])
    await pickTab(wrapper, 'Code')
    expect(reviews()).toEqual(['#1', '#2'])
  })

  it('names the repository of the tab on screen, and all of them on their list', async () => {
    const { wrapper } = await openOn('/pulls')
    const corner = () => wrapper.get('h1').text()
    await vi.waitFor(() => expect(wrapper.find('a[href="/acme/shop"]').exists()).toBe(true))
    expect(corner()).toBe('All repositories')

    await wrapper.get('a[href="/acme/shop"]').trigger('click')
    expect(corner()).toMatch(/shop$/)
    expect(wrapper.get('h1').attributes('title')).toBe('acme/shop')
    expect(tab(wrapper).text()).toBe('Code')

    history.back()
    await vi.waitFor(() => expect(corner()).toBe('All repositories'))
    expect(tabs(wrapper)[0]!.text()).toBe('Code')
    expect(tabs(wrapper)[0]!.attributes('title')).toBe('acme/shop')

    await wrapper.get('li a[href$="/pull/1"]').trigger('click')
    expect(wrapper.get('h1').attributes('title')).toBe('acme/shop')
  })

  it('leads from the code of a repository to its own pull requests, and back to all of them', async () => {
    const { wrapper } = await openOn('/pulls')
    const corner = () => wrapper.get('h1').text()
    const all = () =>
      wrapper.find('nav[aria-label="PR Sift"]').element.parentElement!.querySelector<HTMLElement>('a[title="Back to all repositories"]')
    await vi.waitFor(() => expect(wrapper.find('a[href="/acme/shop"]').exists()).toBe(true))
    // One of the two waits for a review, so the list of all has one and the repository's own has both.
    expect(tab(wrapper).text()).toBe('Pull requests1')
    expect(all()).toBeNull()

    await wrapper.get('a[href="/acme/shop"]').trigger('click')
    const pulls = () => tabs(wrapper).find((a) => a.text().startsWith('Pull requests'))!
    expect(pulls().attributes('href')).toBe('/acme/shop/pulls')
    await vi.waitFor(() => expect(pulls().text()).toBe('Pull requests2'))
    await pickTab(wrapper, 'Pull requests')
    expect(address()).toBe('/acme/shop/pulls')
    expect(corner()).toMatch(/shop$/)
    const rows = () => wrapper.findAll('li a').filter((a) => a.isVisible() && a.attributes('href')!.includes('/pull/'))
    await vi.waitFor(() => expect(rows()).toHaveLength(2))

    // A review opened there goes back there.
    await rows()[1]!.trigger('click')
    expect(tab(wrapper).attributes('aria-label')).toBe('shop#2 Coupons')
    expect(pulls().attributes('href')).toBe('/acme/shop/pulls')
    await pickTab(wrapper, 'Pull requests')
    expect(address()).toBe('/acme/shop/pulls')

    all()!.click()
    await vi.waitFor(() => expect(corner()).toBe('All repositories'))
    expect(address()).toBe('/pulls')
    expect(tab(wrapper).text()).toBe('Pull requests1')
    await vi.waitFor(() => expect(rows()).toHaveLength(1))

    // One opened from the list of all goes back to all, and its code is its own repository's.
    await rows()[0]!.trigger('click')
    expect(pulls().attributes('href')).toBe('/pulls')
    await pickTab(wrapper, 'Pull requests')
    expect(corner()).toBe('All repositories')
    history.back()
    await vi.waitFor(() => expect(tab(wrapper).attributes('aria-label')).toBe('shop#1 Cart drawer'))
    await pickTab(wrapper, 'Code')
    expect(corner()).toMatch(/shop$/)
    const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    escape()
    await vi.waitFor(() => expect(corner()).toBe('All repositories'))
    expect(launcher(wrapper)).toBeUndefined()
  })

  it('steps out with Escape from the list of one repository to the list of all', async () => {
    const { wrapper } = await openOn('/pulls')
    await vi.waitFor(() => expect(wrapper.find('a[href="/acme/shop"]').exists()).toBe(true))
    await wrapper.get('a[href="/acme/shop"]').trigger('click')
    await pickTab(wrapper, 'Pull requests')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await vi.waitFor(() => expect(wrapper.get('h1').text()).toBe('All repositories'))
    expect(launcher(wrapper)).toBeUndefined()
    expect(address()).toBe('/pulls')
  })

  it('changes the theme, the file icons and the code colors from one menu, which stays open for all', async () => {
    const { wrapper, store } = await openOn('/acme/shop')
    const choice = await openLooks(wrapper)
    const root = () => wrapper.get('.ps-root').attributes()

    const part = async (name: string) => {
      await choice(name, 'What to change').trigger('click')
      await flushPromises()
    }

    // Code colours show as soon as they are reached. A theme waits until it is picked.
    await part('Code colors')
    choice('Nord', 'Code colors').element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    expect(root()['data-code']).toBe('nord-light')
    await part('Theme')
    choice('Mono', 'Theme').element.dispatchEvent(new FocusEvent('focus'))
    await flushPromises()
    expect(root()).toMatchObject({ 'data-code': 'github-light', 'data-style': 'prsift' })

    await choice('Mono', 'Theme').trigger('click')
    await flushPromises()
    await part('Code colors')
    await choice('Nord', 'Code colors').trigger('click')
    await flushPromises()
    await part('File icons')
    await choice('Material', 'File icons').trigger('click')
    await flushPromises()
    expect(store.settings).toMatchObject({ themeStyle: 'mono', codeTheme: 'nord', fileIcons: 'material' })
    expect(root()).toMatchObject({ 'data-code': 'nord-light', 'data-style': 'mono' })
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
  })

  it('keeps GitHub out of its own moves, and lets it know when its page has to change', async () => {
    history.pushState(null, '', '/acme/shop/issues')
    const heard: string[] = []
    const listener = () => heard.push(address())
    window.addEventListener('popstate', listener)
    const { wrapper } = await openOn('/acme/shop')
    await vi.waitFor(() => expect(file(wrapper)).toBe('README.md'))
    await pickTab(wrapper, 'Pull requests')
    await pickTab(wrapper, 'Code')
    history.back()
    await vi.waitFor(() => expect(address()).toBe('/acme/shop/pulls'))
    await wrapper.get('[aria-label="Close"]').trigger('click')
    await vi.waitFor(() => expect(address()).toBe('/acme/shop'))
    expect(heard).toEqual([])
    history.back()
    await vi.waitFor(() => expect(heard).toEqual(['/acme/shop/issues']))
    window.removeEventListener('popstate', listener)
  })
})
