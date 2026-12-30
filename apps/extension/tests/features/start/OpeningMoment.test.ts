import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import OpeningMoment from '../../../src/features/start/OpeningMoment.vue'

const finished: (() => void)[] = []

beforeEach(() => {
  finished.length = 0
  Element.prototype.animate = vi.fn(() => {
    const animation = { onfinish: null as (() => void) | null, cancel: vi.fn() }
    finished.push(() => animation.onfinish?.())
    return animation as unknown as Animation
  })
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('OpeningMoment', () => {
  it('closes by itself within two and a half seconds', () => {
    const wrapper = mount(OpeningMoment, { props: { target: () => null }, attachTo: document.body })
    const playing = finished.length
    vi.advanceTimersByTime(2000)
    expect(finished.length).toBe(playing + 1)
    finished.at(-1)!()
    expect(wrapper.emitted('done')).toHaveLength(1)
    wrapper.unmount()
  })

  it('gets out of the way on any key or click', () => {
    for (const event of [new KeyboardEvent('keydown', { key: 'a', bubbles: true }), new MouseEvent('click', { bubbles: true })]) {
      const wrapper = mount(OpeningMoment, { props: { target: () => null }, attachTo: document.body })
      const playing = finished.length
      wrapper.element.dispatchEvent(event)
      expect(finished.length).toBe(playing + 1)
      wrapper.unmount()
    }
  })
})
