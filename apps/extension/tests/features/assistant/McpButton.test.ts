import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import McpButton from '../../../src/features/assistant/McpButton.vue'
import { settingsOpenerKey } from '../../../src/features/settings/useSettingsOpener'
import { installChrome } from '../../helpers/chrome'

enableAutoUnmount(afterEach)
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

async function mountButton(stored: Record<string, unknown>, reviewing = true) {
  const { store } = installChrome()
  Object.assign(store, stored)
  const open = vi.fn()
  const wrapper = mount(McpButton, { props: { reviewing }, global: { provide: { [settingsOpenerKey as symbol]: open } } })
  await vi.advanceTimersByTimeAsync(0)
  await flushPromises()
  return { wrapper, open, name: () => wrapper.get('button').attributes('aria-label'), dot: () => wrapper.get('span').classes() }
}

describe('McpButton', () => {
  it('has no dot until the person connects an assistant, and leads to its settings', async () => {
    const { wrapper, open, name, dot } = await mountButton({})
    await vi.advanceTimersByTimeAsync(10_000)
    expect(name()).toBe('Connect your AI (MCP)')
    expect(dot()).toContain('scale-0')
    await wrapper.get('button').trigger('click')
    expect(open).toHaveBeenCalledWith('ai')
  })

  it('is green while an assistant is connected', async () => {
    const { name, dot } = await mountButton({ settings: { assistantAccess: true }, assistantLinks: 1 })
    expect(name()).toBe('MCP · Connected')
    expect(dot()).toContain('bg-success-fg')
  })

  it('turns red when none connects to the review, but not in its first moment', async () => {
    const { name, dot } = await mountButton({ settings: { assistantAccess: true } })
    expect(dot()).toContain('scale-0')
    await vi.advanceTimersByTimeAsync(3000)
    expect(name()).toBe('MCP · Not connected')
    expect(dot()).toContain('bg-destructive')
  })

  it('is never red away from a review, where nothing can connect', async () => {
    const { name, dot } = await mountButton({ settings: { assistantAccess: true } }, false)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(name()).toBe('MCP · Connects once a pull request is open')
    expect(dot()).toContain('scale-0')
  })
})
