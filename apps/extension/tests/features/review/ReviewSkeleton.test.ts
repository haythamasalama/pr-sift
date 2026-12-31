import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ReviewSkeleton from '../../../src/features/review/ReviewSkeleton.vue'

describe('ReviewSkeleton', () => {
  it('announces loading and draws file cards', () => {
    const wrapper = mount(ReviewSkeleton)
    expect(wrapper.get('[role="status"]').attributes('aria-label')).toBe('Loading pull request')
    expect(wrapper.findAll('.rounded-xl.border')).toHaveLength(3)
    expect(wrapper.text()).toBe('')
  })
})
