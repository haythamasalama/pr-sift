import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LoadProblem from '../../../src/features/review/LoadProblem.vue'

describe('LoadProblem', () => {
  it.each([
    ['offline', 'No internet connection'],
    ['timeout', 'GitHub is taking too long to answer'],
    ['network', 'Could not reach GitHub'],
    ['interrupted', 'Could not reach GitHub'],
  ] as const)('names a %s failure in plain words and offers another try', async (failure, title) => {
    const wrapper = mount(LoadProblem, { props: { failure, error: 'raw browser message' } })
    expect(wrapper.get('[role="alert"]').text()).toContain(title)
    expect(wrapper.text()).not.toContain('raw browser message')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it("shows GitHub's own reason when it did answer", () => {
    const wrapper = mount(LoadProblem, { props: { failure: null, error: '404: Not Found' } })
    expect(wrapper.text()).toContain('Could not load this pull request')
    expect(wrapper.text()).toContain('404: Not Found')
  })
})
