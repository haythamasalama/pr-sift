import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ClipStage from '../../src/components/ClipStage.vue'

enableAutoUnmount(afterEach)

let show: (isIntersecting: boolean) => Promise<void>
let played: string[]
let play: ReturnType<typeof vi.spyOn>
let pause: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  played = []
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    played.push(this.getAttribute('src') ?? '')
  })
  pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        show = async (isIntersecting) => {
          callback([{ isIntersecting }])
          await nextTick()
        }
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => vi.restoreAllMocks())

const clip = (props = {}) => mount(ClipStage, { props: { id: 'hide', field: 'yellow', dark: false, label: 'Hide a folder', ...props } })

describe('ClipStage', () => {
  it('loads nothing until it is on screen, then plays what it loaded', async () => {
    const wrapper = clip()
    expect(wrapper.find('video').attributes('src')).toBeUndefined()
    await show(true)
    // play() before the address is there would leave it stopped on its first picture.
    expect(played).toEqual([wrapper.find('video').attributes('src')])
    expect(played[0]).toContain('hide-light')
    pause.mockClear()
    await show(false)
    expect(pause).toHaveBeenCalledOnce()
  })

  it('shows a skeleton until its first picture is ready, and goes on playing then', async () => {
    const wrapper = clip()
    await show(true)
    expect(wrapper.find('.clip-bones').exists()).toBe(true)
    play.mockClear()
    await wrapper.find('video').trigger('loadeddata')
    expect(wrapper.find('.clip-bones').exists()).toBe(false)
    expect(play).toHaveBeenCalledOnce()
  })

  it('waits for a press when less motion is asked for', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduced-motion'),
      addEventListener() {},
      removeEventListener() {},
    }))
    const wrapper = clip()
    await show(true)
    await wrapper.find('video').trigger('loadeddata')
    expect(play).not.toHaveBeenCalled()
    await wrapper.find('button[aria-label="Play"]').trigger('click')
    expect(play).toHaveBeenCalledOnce()
    expect(wrapper.find('button').attributes('aria-label')).toBe('Pause')
  })

  it('takes the dark film in the dark', async () => {
    const wrapper = clip()
    await show(true)
    await wrapper.setProps({ dark: true })
    expect(wrapper.find('video').attributes('src')).toContain('hide-dark')
  })

  it('comes from one commit on GitHub, so an older version keeps its own films', async () => {
    const wrapper = clip()
    await show(true)
    expect(wrapper.find('video').attributes('src')).toMatch(
      /^https:\/\/raw\.githubusercontent\.com\/haythamasalama\/pr-sift\/[0-9a-f]{40}\/media\/clips\/hide-light\.webm$/,
    )
  })

  it('shows its still when GitHub can’t be reached', async () => {
    const wrapper = clip()
    await show(true)
    await wrapper.find('video').trigger('error')
    expect(wrapper.find('.clip-still').attributes()).toMatchObject({ alt: 'Hide a folder' })
    expect(wrapper.find('.clip-still').attributes('src')).toContain('hide-light')
    expect(wrapper.find('.clip-bones').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('shows its still while the clip is slow, and the clip once it is there', async () => {
    vi.useFakeTimers()
    const wrapper = clip()
    await show(true)
    expect(wrapper.find('.clip-still').exists()).toBe(false)
    vi.advanceTimersByTime(2500)
    await nextTick()
    expect(wrapper.find('.clip-still').exists()).toBe(true)
    await wrapper.find('video').trigger('loadeddata')
    expect(wrapper.find('.clip-still').exists()).toBe(false)
    vi.useRealTimers()
  })
})
