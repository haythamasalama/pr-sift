import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Hints from '../../src/components/Hints.vue'

const REST = 350

describe('Hints', () => {
  let root: HTMLElement
  let wrapper: ReturnType<typeof mount>
  const el = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!
  const hint = () => document.querySelector('[data-slot="tooltip-content"]')
  const point = (to: Element) => to.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }))
  const pass = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms)
    await nextTick()
  }

  beforeEach(() => {
    vi.useFakeTimers()
    root = document.createElement('div')
    root.innerHTML = `
      <button data-slot="button" id="gear" title="Settings"><svg></svg></button>
      <button data-slot="button" id="close" title="Close"><svg></svg></button>
      <button data-slot="button" id="menu" title="Appearance" aria-expanded="true"><svg></svg></button>
      <button data-slot="button" id="words" title="src/**">Backend</button>
      <p id="path" title="app/Cart/Cart.php">Cart.php</p>
      <div id="blocked" title="Can’t merge\nHas merge conflicts" tabindex="0"><button disabled>Merge</button></div>
      <p id="page">Page</p>`
    document.body.appendChild(root)
    wrapper = mount(Hints, { props: { root }, attachTo: root })
  })
  afterEach(() => {
    wrapper.unmount()
    root.remove()
    vi.useRealTimers()
  })

  it('says what an icon does once the pointer rests on it, and never twice', async () => {
    point(el('gear').querySelector('svg')!)
    await pass(REST - 50)
    expect(hint()).toBeNull()
    await pass(50)
    expect(hint()?.textContent).toContain('Settings')
    // The browser would write its own line over it.
    expect(el('gear').hasAttribute('title')).toBe(false)
    point(el('page'))
    await pass(0)
    expect(el('gear').title).toBe('Settings')
  })

  it('moves to the next icon without a wait, and goes away on a press', async () => {
    point(el('gear'))
    await pass(REST)
    point(el('close'))
    await pass(0)
    expect(hint()?.textContent).toContain('Close')
    el('close').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await pass(REST)
    expect(el('close').title).toBe('Close')
    expect(hint()?.getAttribute('data-state') ?? 'closed').toBe('closed')
  })

  it('waits longer where there are words, and says a reason on a line of its own', async () => {
    for (const [id, lines] of [
      ['words', ['src/**']],
      ['blocked', ['Can’t merge', 'Has merge conflicts']],
    ] as const) {
      point(el(id))
      await pass(REST)
      expect(hint()?.getAttribute('data-state') ?? 'closed').toBe('closed')
      await pass(REST)
      expect([...hint()!.querySelectorAll('span.max-w-full')].map((line) => line.textContent)).toEqual(lines)
      el(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
      await pass(REST)
    }
  })

  it.each([
    ['whose menu is open', 'menu'],
    ['that is read in full already', 'path'],
  ])('says nothing about something %s, and keeps the browser quiet too', async (_, id) => {
    point(el(id))
    await pass(1000)
    expect(hint()).toBeNull()
    expect(el(id).hasAttribute('title')).toBe(false)
    point(el('page'))
    expect(el(id).title).not.toBe('')
  })
})
