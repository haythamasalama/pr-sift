import { mount } from '@vue/test-utils'
import { parsePatch } from '@pr-sift/core'
import { shallowRef } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import NoteLines from '../../../src/features/notes/NoteLines.vue'
import { portalTargetKey } from '../../../src/lib/portal'

const rows = parsePatch('@@ -1,1 +1,3 @@\n one\n+two\n+three')

describe('NoteLines', () => {
  it('names the lines, and moves each end by one line behind a press', async () => {
    const target = document.createElement('div')
    document.body.appendChild(target)
    const wrapper = mount(NoteLines, {
      props: { rows, side: 'new', modelValue: { start: 2, end: 2 } },
      global: { provide: { [portalTargetKey as symbol]: shallowRef(target) } },
      attachTo: document.body,
    })
    expect(wrapper.text()).toBe('Line 2')
    await wrapper.find('button').trigger('click')
    const step = (label: string) => document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!
    await vi.waitFor(() => expect(step('First line one earlier')).not.toBeNull())
    // One line has nothing between its ends, so the first can't pass the last.
    expect(step('First line one later').disabled).toBe(true)
    step('First line one earlier').click()
    step('Last line one later').click()
    expect(wrapper.emitted('update:modelValue')).toEqual([[{ start: 1, end: 2 }], [{ start: 1, end: 3 }]])
    wrapper.unmount()
  })
})
