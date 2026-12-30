import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/content/App.vue'
import { installChrome } from '../helpers/chrome'
import { fakeGithub } from '../helpers/githubCode'

const launcher = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('button').find((b) => b.text().includes('PR Sift'))
const closeButton = (wrapper: ReturnType<typeof mount>) => wrapper.find('[aria-label="Close"]')

describe('App on repository code', () => {
  beforeEach(() => {
    fakeGithub().store.settings = { autoOpen: true }
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    sessionStorage.clear()
    document.body.innerHTML = ''
  })

  it('opens the code from the button, never by itself, and closes with Escape', async () => {
    history.pushState({}, '', '/acme/shop/tree/main/app')
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    await new Promise((done) => setTimeout(done, 50))
    expect(closeButton(wrapper).exists()).toBe(false)
    await launcher(wrapper)!.trigger('click')
    await vi.waitFor(() => expect(wrapper.find('header [title="acme/shop"]').exists()).toBe(true))
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    wrapper.unmount()
  })

  it('has no button on pages without code, and closes when the page moves to another repository', async () => {
    history.pushState({}, '', '/acme/shop/issues')
    const wrapper = mount(App, { attachTo: document.body })
    await new Promise((done) => setTimeout(done, 50))
    expect(launcher(wrapper)).toBeUndefined()
    history.pushState({}, '', '/acme/shop')
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined(), { timeout: 2000 })
    await launcher(wrapper)!.trigger('click')
    history.pushState({}, '', '/acme/other')
    await vi.waitFor(() => expect(closeButton(wrapper).exists()).toBe(false), { timeout: 2000 })
    expect(launcher(wrapper)).toBeDefined()
    wrapper.unmount()
  })
})

describe('App launcher', () => {
  beforeEach(() => {
    installChrome()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    )
    history.pushState({}, '', '/o/r/pull/1/files')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    sessionStorage.clear()
    document.body.innerHTML = ''
  })

  it('opens the review again after closing it, as many times as needed', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())

    for (let round = 0; round < 3; round++) {
      await launcher(wrapper)!.trigger('click')
      await vi.waitFor(() => expect(closeButton(wrapper).exists()).toBe(true))
      await closeButton(wrapper).trigger('click')
      await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    }
    wrapper.unmount()
  })

  it('keeps a separate empty container for menus and dialogs, away from the nodes Vue patches', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    const portal = wrapper.element.lastElementChild
    expect(portal?.tagName).toBe('DIV')
    expect(portal?.childElementCount).toBe(0)
    wrapper.unmount()
  })

  it('says on the launcher that an update is ready to restart', async () => {
    const { store } = installChrome()
    store.updateReady = '1.2.0'
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(wrapper.find('[data-launcher-update]').exists()).toBe(true))
    expect(wrapper.find('.launcher-tip').text()).toBe('PR Sift 1.2.0 is ready')
    wrapper.unmount()
  })

  it('shows on any GitHub page only until a new user has pressed it once', async () => {
    history.pushState({}, '', '/notifications')
    const { store } = installChrome()
    const known = mount(App, { attachTo: document.body })
    await new Promise((done) => setTimeout(done, 50))
    expect(launcher(known)).toBeUndefined()
    known.unmount()

    store.start = { fresh: true, opens: 0 }
    const fresh = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(fresh)).toBeDefined())
    await launcher(fresh)!.trigger('click')
    expect(closeButton(fresh).exists()).toBe(false)
    expect(fresh.find('.launcher-tip').attributes('data-pinned')).toBe('true')
    fresh.unmount()
  })

  it('counts each press, and opens for a page the toolbar menu sent here', async () => {
    const { store } = installChrome()
    history.pushState({}, '', '/o/r/pull/1/files#pr-sift')
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(closeButton(wrapper).exists()).toBe(true), { timeout: 2000 })
    expect(location.hash).toBe('')
    await vi.waitFor(() => expect(store.start).toMatchObject({ opens: 1 }))
    wrapper.unmount()
  })

  it('waits for a click by default', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    await new Promise((done) => setTimeout(done, 50))
    expect(closeButton(wrapper).exists()).toBe(false)
    wrapper.unmount()
  })

  it('opens the review on its own when Open PR Sift automatically is on, and stays closed once closed', async () => {
    const { store } = installChrome()
    store.settings = { autoOpen: true }
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(closeButton(wrapper).exists()).toBe(true))
    await closeButton(wrapper).trigger('click')
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    await new Promise((done) => setTimeout(done, 900))
    expect(closeButton(wrapper).exists()).toBe(false)

    history.pushState({}, '', '/o/r/pull/2/files')
    await vi.waitFor(() => expect(closeButton(wrapper).exists()).toBe(true), { timeout: 2000 })
    wrapper.unmount()
  })

  it("stays out of GitHub's conflict editor, even when the review opens by itself", async () => {
    const { store } = installChrome()
    store.settings = { autoOpen: true }
    history.pushState({}, '', '/o/r/pull/1/conflicts')
    const wrapper = mount(App, { attachTo: document.body })
    await new Promise((done) => setTimeout(done, 100))
    expect(closeButton(wrapper).exists()).toBe(false)
    expect(launcher(wrapper)).toBeUndefined()
    wrapper.unmount()
  })

  it('leaves the launcher plain when there is no update', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    expect(launcher(wrapper)!.attributes('title')).toBeUndefined()
    expect(launcher(wrapper)!.find('[data-update-dot]').exists()).toBe(false)
    expect(launcher(wrapper)!.find('[data-update-badge]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('offers the list on a pull requests page, and asks GitHub nothing until it opens', async () => {
    const { store, sent } = installChrome()
    store.token = 't'
    history.pushState({}, '', '/o/r/pulls')
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    await new Promise((done) => setTimeout(done, 50))
    expect(sent.filter((m) => m.type === 'gh')).toEqual([])
    await launcher(wrapper)!.trigger('click')
    await vi.waitFor(() => expect(sent.some((m) => m.path === '/graphql')).toBe(true))
    wrapper.unmount()
  })

  it.each([
    ['/o/r/pull/1', undefined, true],
    ['/o/r/pulls', 't', true],
    ['/pulls', 't', true],
    ['/o/r/pulls', undefined, false],
    ['/o/r/pulls?q=is%3Apr+is%3Aclosed', 't', false],
  ])('on %s with token %s opens by itself: %s', async (path, token, opens) => {
    const { store } = installChrome()
    store.settings = { autoOpen: true }
    store.token = token
    history.pushState({}, '', path)
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper) ?? closeButton(wrapper).exists()).toBeTruthy())
    await new Promise((done) => setTimeout(done, 100))
    expect(closeButton(wrapper).exists()).toBe(opens)
    wrapper.unmount()
  })
})
