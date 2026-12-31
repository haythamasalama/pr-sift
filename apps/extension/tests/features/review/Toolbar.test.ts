import { mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { describe, expect, it } from 'vitest'
import Toolbar from '../../../src/features/review/Toolbar.vue'
import { portalTargetKey } from '../../../src/lib/portal'

const props = { title: 'Title', number: 1, done: 0, total: 3, noteCount: 0, compact: false }

describe('Toolbar while loading', () => {
  it('shows placeholders instead of the title and the progress', () => {
    const wrapper = mount(Toolbar, {
      props: { ...props, loading: true },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(null) } },
    })
    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('0/3')
    expect(wrapper.findAll('[data-slot="skeleton"]').length).toBeGreaterThanOrEqual(2)
  })
})
