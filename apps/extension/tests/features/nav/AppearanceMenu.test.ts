import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import type { Settings } from '../../../src/lib/types'
import AppearanceMenu from '../../../src/features/nav/AppearanceMenu.vue'
import { CODE_THEMES, FILE_ICONS, THEME_STYLES, useAppearance } from '../../../src/features/appearance/useAppearance'
import { installChrome } from '../../helpers/chrome'

enableAutoUnmount(afterEach)

const menu = () => document.querySelector<HTMLElement>('[role=menu]')
const items = (from: ParentNode = menu()!) => [...from.querySelectorAll<HTMLElement>('[role=menuitemradio]')]
const rows = () => items(menu()!.querySelector('[data-list]')!).map((i) => i.textContent!.replace('Aa', '').trim())
const item = (name: string) => items().find((i) => i.textContent!.replace('Aa', '').trim() === name)!

async function open(props = {}) {
  const { store } = installChrome()
  const wrapper = mount(AppearanceMenu, { props, attachTo: document.body })
  await flushPromises()
  await wrapper.find('button').trigger('keydown', { key: 'Enter' })
  await flushPromises()
  return { store: store as { settings?: Partial<Settings> }, wrapper }
}
const press = async (name: string) => {
  item(name).click()
  await flushPromises()
}

describe('AppearanceMenu', () => {
  it('shows one list at a time, and opens on the one that was open last', async () => {
    const { wrapper } = await open()
    expect(rows()).toEqual(THEME_STYLES.map((t) => t.label))
    await press('Code colors')
    expect(rows()).toEqual(CODE_THEMES.map((t) => t.label))
    await press('File icons')
    expect(rows()).toEqual(FILE_ICONS.map((t) => t.label))
    wrapper.unmount()
    await open()
    expect(rows()).toEqual(FILE_ICONS.map((t) => t.label))
    await press('Theme')
  })

  it('stays open after a pick, and closes when the tabs move', async () => {
    const { store } = await open()
    await press('Mono')
    expect(store.settings).toMatchObject({ themeStyle: 'mono' })
    expect(item('Mono').dataset.state).toBe('checked')
    await press('Top bar')
    expect(store.settings).toMatchObject({ tabPlace: 'top' })
    expect(menu()).toBeNull()
  })

  it('tries code colors on the code behind, and puts them back when the part changes', async () => {
    const { store } = await open()
    const code = () => useAppearance().rootAttrs.value['data-code']
    await press('Code colors')
    item('Nord').focus()
    expect(code()).toContain('nord')
    await press('Theme')
    expect(code()).not.toContain('nord')
    expect(store.settings?.codeTheme).not.toBe('nord')
  })

  it('moves between its parts with Left and Right', async () => {
    await open()
    item('Theme').focus()
    item('Theme').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await flushPromises()
    expect(rows()).toEqual(CODE_THEMES.map((t) => t.label))
    expect(document.activeElement).toBe(item('Code colors'))
    item('Code colors').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    await flushPromises()
    expect(rows()).toEqual(THEME_STYLES.map((t) => t.label))
  })

  it('leaves the place of the tabs out where there is no room for them on the side', async () => {
    await open({ places: false })
    expect(items().some((i) => i.textContent!.includes('Sidebar'))).toBe(false)
  })
})
