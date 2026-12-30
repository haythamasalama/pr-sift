import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPane, type Pane } from '../../../src/features/nav/pane'
import { installChrome } from '../../helpers/chrome'

async function open(settings = {}) {
  const { store } = installChrome()
  store.settings = settings
  let pane!: Pane
  const wrapper = mount(defineComponent({ setup: () => ((pane = createPane()), () => h('div')) }))
  await flushPromises()
  return { pane, store, wrapper }
}

describe('the column with the files', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('opens as it was left, and remembers when it is hidden', async () => {
    const { pane, store } = await open({ sidebarWidth: 340, sidebarCollapsed: false })
    expect([pane.width.value, pane.shown.value]).toEqual([340, true])
    pane.toggle()
    expect(pane.shown.value).toBe(false)
    await vi.waitFor(() => expect(store.settings).toMatchObject({ sidebarCollapsed: true }))
  })

  it('goes back to its first width', async () => {
    const { pane, store } = await open({ sidebarWidth: 500 })
    pane.reset()
    expect(pane.width.value).toBe(292)
    await vi.waitFor(() => expect(store.settings).toMatchObject({ sidebarWidth: 292 }))
  })

  it('is a drawer in a narrow window, which leaves the saved choice alone', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({ media, matches: true, addEventListener() {}, removeEventListener() {} }))
    const { pane, store } = await open({ sidebarCollapsed: false })
    expect(pane.shown.value).toBe(false)
    pane.toggle()
    expect(pane.shown.value).toBe(true)
    pane.done()
    expect(pane.shown.value).toBe(false)
    expect(store.settings).toEqual({ sidebarCollapsed: false })
  })
})
