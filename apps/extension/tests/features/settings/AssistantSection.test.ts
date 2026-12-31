import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AssistantSection from '../../../src/features/settings/AssistantSection.vue'
import { installChrome } from '../../helpers/chrome'

describe('AssistantSection', () => {
  it('shows the setup of the chosen assistant, starting from the one notes are copied for', async () => {
    const { store } = installChrome()
    store.settings = { assistant: 'codex' }
    const wrapper = mount(AssistantSection, { props: { modelValue: true } })
    await flushPromises()
    const setup = () => wrapper.get('[data-mcp-setup]').text()
    expect(setup()).toMatch(/^codex mcp add pr-sift -- npx -y https:/)
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Cursor')!
      .trigger('click')
    expect(JSON.parse(setup()).mcpServers['pr-sift'].command).toBe('npx')
    expect(wrapper.text()).toContain('~/.cursor/mcp.json')
  })

  it('folds the setup away once an assistant connects, and keeps it folded while none is running', async () => {
    const { store } = installChrome()
    const wrapper = mount(AssistantSection, { props: { modelValue: true } })
    await flushPromises()
    const shows = (selector: string) => wrapper.find(selector).exists()
    const status = () => wrapper.get('[data-link-status]').text()
    expect(shows('[data-mcp-setup]')).toBe(true)
    expect(status()).toBe('Not connected')

    const change = async (values: Record<string, unknown>) => {
      await chrome.storage.local.set(values)
      const changes = Object.fromEntries(Object.entries(values).map(([key, newValue]) => [key, { newValue }]))
      for (const [listener] of vi.mocked(chrome.storage.onChanged.addListener).mock.calls) listener(changes, 'local')
      await flushPromises()
    }
    await change({ assistantKey: 'key', assistantLinks: 1 })
    expect(status()).toBe('Connected')
    expect(shows('[data-mcp-setup]')).toBe(false)
    expect(wrapper.text()).toContain('Add another AI')

    await change({ assistantLinks: 0 })
    expect(status()).toBe('Not connected')
    expect(shows('[data-mcp-setup]')).toBe(false)
    expect(store.assistantKey).toBe('key')
  })

  it('is one switch while it is off', async () => {
    installChrome()
    const wrapper = mount(AssistantSection, { props: { modelValue: false } })
    await flushPromises()
    expect(wrapper.find('[data-link-status]').exists()).toBe(false)
    expect(wrapper.findAll('button').map((b) => b.attributes('role'))).toEqual(['switch'])
  })

  it('shows what to ask only when pressed, and copies a question with a press', async () => {
    installChrome()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const wrapper = mount(AssistantSection, { props: { modelValue: true } })
    await flushPromises()
    expect(wrapper.findAll('[data-mcp-question]')).toHaveLength(0)
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'What you can ask')!
      .trigger('click')
    const questions = wrapper.findAll('[data-mcp-question]')
    expect(questions).toHaveLength(3)
    await questions[1]!.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('Which file should I read first?')
    expect(questions[1]!.find('[aria-label="Copied"]').exists()).toBe(true)
  })
})
