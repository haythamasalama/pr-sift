import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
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
})
