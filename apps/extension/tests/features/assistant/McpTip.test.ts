import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import McpTip from '../../../src/features/assistant/McpTip.vue'
import { settingsOpenerKey } from '../../../src/features/settings/useSettingsOpener'
import { installChrome } from '../../helpers/chrome'

const show = async (props = { connected: false, autoOpen: true }, openSettings = vi.fn()) => {
  const wrapper = mount(McpTip, { props, global: { provide: { [settingsOpenerKey as symbol]: openSettings } } })
  await flushPromises()
  return wrapper
}

describe('McpTip', () => {
  it('shows once, even when nobody closes it', async () => {
    const { store } = installChrome()
    expect((await show()).text()).toContain('Try the PR Sift MCP')
    expect(store.mcpTipShown).toBe(true)
    expect((await show()).text()).toBe('')
  })

  it('opens the AI settings', async () => {
    installChrome()
    const openSettings = vi.fn()
    const wrapper = await show(undefined, openSettings)
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Set up')!
      .trigger('click')
    expect(openSettings).toHaveBeenCalledWith('ai')
    expect(wrapper.text()).toBe('')
  })

  it('stays away once an assistant is connected', async () => {
    const { store } = installChrome()
    expect((await show({ connected: true, autoOpen: true })).text()).toBe('')
    expect(store.mcpTipShown).toBeUndefined()
  })

  it('waits for the tip about opening on its own', async () => {
    const { store } = installChrome()
    expect((await show({ connected: false, autoOpen: false })).text()).toBe('')
    expect(store.mcpTipShown).toBeUndefined()
    store.autoOpenTipDismissed = true
    expect((await show({ connected: false, autoOpen: false })).text()).toContain('Try the PR Sift MCP')
  })
})
