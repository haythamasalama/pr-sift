import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ProgressRing from '@/features/review/ProgressRing.vue'

describe('ProgressRing', () => {
  const animate = vi.fn()
  const { animate: before } = SVGElement.prototype
  beforeEach(() => {
    animate.mockClear()
    SVGElement.prototype.animate = animate
  })
  afterEach(() => {
    SVGElement.prototype.animate = before
  })

  it('beats once when a file is marked viewed, not when it is taken back or the filter changes', async () => {
    const ring = mount(ProgressRing, { props: { done: 3, total: 9 } })
    expect(animate).not.toHaveBeenCalled()
    await ring.setProps({ done: 4 })
    expect(animate).toHaveBeenCalledOnce()
    await ring.setProps({ done: 3 })
    await ring.setProps({ done: 12, total: 40 })
    expect(animate).toHaveBeenCalledOnce()
  })

  it('stays still on the tab of a review', async () => {
    const ring = mount(ProgressRing, { props: { done: 3, total: 9, small: true } })
    await ring.setProps({ done: 4 })
    expect(animate).not.toHaveBeenCalled()
  })

  it('ends in a check once every file is viewed', async () => {
    const ring = mount(ProgressRing, { props: { done: 8, total: 9 } })
    expect(ring.find('path').exists()).toBe(false)
    await ring.setProps({ done: 9 })
    expect(ring.find('path').exists()).toBe(true)
    expect(ring.attributes('aria-label')).toBe('9 of 9 files viewed')
  })

  it('has no check when there is nothing to view', () => {
    expect(
      mount(ProgressRing, { props: { done: 0, total: 0 } })
        .find('path')
        .exists(),
    ).toBe(false)
  })
})
