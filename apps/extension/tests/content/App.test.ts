import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pullItem } from '@pr-sift/core/testing'
import App from '../../src/content/App.vue'
import { installChrome } from '../helpers/chrome'
import { githubPulls } from '../helpers/githubPulls'
import { fakeGithub } from '../helpers/githubCode'

const launcher = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('button').find((b) => b.text().includes('PR Sift'))
const closeButton = (wrapper: ReturnType<typeof mount>) => wrapper.find('[aria-label="Close"]')

describe('App on repository code', () => {
  beforeEach(() => {
    fakeGithub().store.settings = { autoOpen: true }
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('opens the code from the button, never by itself, and closes with Escape', async () => {
    history.pushState({}, '', '/acme/shop/tree/main/app')
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    await new Promise((done) => setTimeout(done, 50))
    expect(closeButton(wrapper).exists()).toBe(false)
    await launcher(wrapper)!.trigger('click')
    await vi.waitFor(() => expect(wrapper.find('h1').text()).toBe('acme/shop'))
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

  it('marks the launcher with an amber dot while an update is ready to restart', async () => {
    const { store } = installChrome()
    store.updateReady = '1.2.0'
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)?.attributes('title')).toBe('PR Sift 1.2.0 is ready'))
    const dot = launcher(wrapper)!.find('[data-update-dot]')
    expect(dot.classes()).toContain('bg-attention')
    expect(dot.text()).toBe('PR Sift 1.2.0 is ready')
    expect(launcher(wrapper)!.find('[data-update-badge]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('shows the new version as a green badge, not a dot, right after an update', async () => {
    const { store } = installChrome()
    store.updated = { version: '1.2.0', previous: '1.1.0' }
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)?.attributes('title')).toBe('PR Sift was updated to 1.2.0'))
    const badge = launcher(wrapper)!.find('[data-update-badge]')
    expect(badge.classes()).toContain('text-success-fg')
    expect(badge.text()).toContain('1.2.0')
    expect(launcher(wrapper)!.find('[data-update-dot]').exists()).toBe(false)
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

  it('gives a pull request opened from the list its own address, and Back returns to the list', async () => {
    const github = githubPulls([pullItem(1), pullItem(2)])
    const { store } = installChrome(github.respond)
    store.token = 't'
    history.pushState({}, '', '/acme/shop/pulls?q=is%3Aopen')
    const wrapper = mount(App, { attachTo: document.body })
    await vi.waitFor(() => expect(launcher(wrapper)).toBeDefined())
    await launcher(wrapper)!.trigger('click')
    await vi.waitFor(() => expect(wrapper.find('li a').exists()).toBe(true))
    const back = () => wrapper.find('[aria-label="Back to the list"]')
    const address = () => location.pathname + location.search

    await wrapper.get('li a').trigger('click')
    expect(address()).toBe('/acme/shop/pull/1')
    // Longer than the check for a page change, which must not take this for GitHub's own page.
    await new Promise((done) => setTimeout(done, 900))
    expect(back().exists()).toBe(true)
    await wrapper.get('[aria-label="Next pull request"]').trigger('click')
    expect(address()).toBe('/acme/shop/pull/2')

    history.back()
    await vi.waitFor(() => expect(back().exists()).toBe(false))
    expect(address()).toBe('/acme/shop/pulls?q=is%3Aopen')
    expect(wrapper.find('li a').exists()).toBe(true)
    history.forward()
    await vi.waitFor(() => expect(back().exists()).toBe(true))

    await back().trigger('click')
    await vi.waitFor(() => expect(address()).toBe('/acme/shop/pulls?q=is%3Aopen'))
    await wrapper.get('li a').trigger('click')
    await closeButton(wrapper).trigger('click')
    await vi.waitFor(() => expect(address()).toBe('/acme/shop/pulls?q=is%3Aopen'))
    expect(launcher(wrapper)).toBeDefined()
    wrapper.unmount()
  })
})
