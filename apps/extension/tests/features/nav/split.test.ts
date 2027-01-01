import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import PairTab from '@/features/nav/PairTab.vue'
import SplitLine from '@/features/nav/SplitLine.vue'
import { useTabDrag, type Side } from '@/features/nav/halves'
import { rowsOf, type OpenTab } from '@/features/nav/tabItems'
import { useNavigation } from '@/features/nav/useNavigation'

const pr = (number: number, repo = 'shop') => ({ owner: 'acme', repo, number })
const openTab = (number: number): OpenTab => ({
  key: `review:acme/shop#${number}`,
  number: `#${number}`,
  href: `/acme/shop/pull/${number}`,
  pr: pr(number),
  title: `fix(cart): part ${number}`,
  done: 0,
  total: 2,
})

enableAutoUnmount(afterEach)
beforeEach(() => sessionStorage.clear())
afterEach(() => history.replaceState(null, '', '/'))

/** PR Sift on pull request 1, with 2 and 3 open beside it. */
function opened(path = '/acme/shop/pull/1') {
  history.replaceState(null, '', path)
  const nav = useNavigation()
  nav.sync()
  nav.start()
  nav.reviews.open(pr(2))
  nav.reviews.open(pr(3))
  const { split } = nav
  const sides = () => [split.pair.value?.left?.number, split.pair.value?.right?.number]
  const now = () => (nav.view.value?.kind === 'review' ? nav.view.value.pr.number : nav.view.value?.kind)
  return { nav, split, sides, now }
}

describe('two tabs on one page', () => {
  it('puts a tab on a side and leaves the other one to what was on screen', () => {
    const { split, sides, now } = opened()
    split.put(pr(2), 'right')
    expect(sides()).toEqual([1, 2])
    expect(now()).toBe(2)
    expect(location.pathname).toBe('/acme/shop/pull/2')
  })

  it('takes the place of the tab on that side', () => {
    const { split, sides } = opened()
    split.put(pr(2), 'right')
    split.put(pr(3), 'left')
    expect(sides()).toEqual([3, 2])
  })

  it('changes the sides when a tab goes to the other one', () => {
    const { split, sides } = opened()
    split.put(pr(2), 'right')
    split.put(pr(2), 'left')
    expect(sides()).toEqual([2, 1])
    split.swap()
    expect(sides()).toEqual([1, 2])
  })

  it('asks for the other tab when the one on screen takes a side', () => {
    const { split, sides } = opened()
    split.put(pr(1), 'right')
    expect(sides()).toEqual([undefined, 1])
    expect(split.gap.value).toBe('left')
  })

  it('stays together behind a third tab, and starts anew when that one is split', () => {
    const { nav, split, sides } = opened()
    split.put(pr(2), 'right')
    nav.go({ kind: 'review', pr: pr(3) })
    expect(split.on.value).toBe(false)
    nav.go({ kind: 'review', pr: pr(1) })
    expect(split.on.value).toBe(true)
    nav.go({ kind: 'review', pr: pr(3) })
    split.put(pr(2), 'left')
    expect(sides()).toEqual([2, 3])
  })

  it('gives the page to the other side when one is closed, and keeps both tabs', () => {
    const { nav, split, now } = opened()
    split.put(pr(2), 'right')
    split.leave('right')
    expect(split.pair.value).toBeNull()
    expect(now()).toBe(1)
    expect(nav.reviews.tabs.value).toHaveLength(3)
  })

  it('goes to the other side when a tab of the pair is closed', () => {
    const { nav, split, now } = opened()
    split.put(pr(2), 'left')
    nav.closeReview(pr(2))
    expect(split.pair.value).toBeNull()
    expect(now()).toBe(1)
    expect(nav.reviews.tabs.value.map((tab) => tab.pr.number)).toEqual([1, 3])
  })

  it('takes what is opened from the list to the empty side', () => {
    const { nav, split, sides } = opened()
    split.open()
    nav.toPulls()
    nav.openReview(pr(9), 'feat: nine')
    expect(sides()).toEqual([1, 9])
    expect(split.on.value).toBe(true)
  })

  it('forgets an empty side once the person goes on to another tab', () => {
    const { nav, split } = opened()
    split.open()
    nav.go({ kind: 'review', pr: pr(3) })
    expect(split.pair.value).toBeNull()
  })

  it('moves between the halves without a step for Back', () => {
    const { split } = opened()
    split.put(pr(2), 'right')
    const steps = history.length
    split.show(pr(1))
    split.show(pr(2))
    expect(history.length).toBe(steps)
  })

  it('is there again after a reload, also with a tab of another repository', async () => {
    const { nav, split } = opened()
    nav.reviews.open(pr(5, 'api'))
    split.put(pr(5, 'api'), 'right')
    await Promise.resolve()
    const again = opened()
    expect(again.sides()).toEqual([1, 5])
    expect(again.split.on.value).toBe(true)
    expect(again.nav.shown.value.map((tab) => tab.pr.number)).toContain(5)
  })
})

describe('the row of tabs', () => {
  const [one, two, three] = [openTab(1), openTab(2), openTab(3)] as const

  it('has the pair as one, where the first of its two stood', () => {
    const pair = { on: true, left: three, right: two }
    expect(rowsOf([one, two, three], pair)).toEqual([one, pair])
    expect(rowsOf([one, two])).toEqual([one, two])
  })

  it('names both halves and marks the one in use', () => {
    const wrapper = mount(PairTab, { props: { pair: { on: true, left: one, right: two }, current: two.key } })
    const halves = wrapper.findAll('a')
    expect(halves.map((half) => half.text())).toEqual(['#1Part 1', '#2Part 2'])
    expect(halves.map((half) => half.attributes('aria-current'))).toEqual([undefined, 'page'])
  })

  it('says that a side is still to be chosen', () => {
    expect(mount(PairTab, { props: { pair: { on: true, left: one, right: null }, current: one.key } }).text()).toContain('Choose a tab')
  })
})

describe('dragging a tab', () => {
  const pointer = (type: string, x: number, y = 100, init = {}) =>
    new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, ...init })

  function area() {
    const drops: [string, Side][] = []
    const picks: string[] = []
    const wrapper = mount(
      defineComponent(() => {
        const { dragged, grab } = useTabDrag<string>({
          area: () => ({ getBoundingClientRect: () => new DOMRect(0, 50, 1000, 500) }) as HTMLElement,
          at: () => 50,
          drop: (tab, side) => drops.push([tab, side]),
        })
        return () =>
          h('a', { onPointerdown: (e: PointerEvent) => grab(e, 'tab'), onClick: () => picks.push('tab') }, dragged.value?.side ?? 'none')
      }),
      { attachTo: document.body },
    )
    return { wrapper, drops, picks, el: wrapper.element }
  }

  it('drops it on the half under the pointer, and the press is no click', async () => {
    const { wrapper, el, drops, picks } = area()
    el.dispatchEvent(pointer('pointerdown', 100, 20))
    window.dispatchEvent(pointer('pointermove', 800))
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('right')
    window.dispatchEvent(pointer('pointermove', 200))
    window.dispatchEvent(pointer('pointerup', 200))
    el.dispatchEvent(pointer('click', 200))
    expect(drops).toEqual([['tab', 'left']])
    expect(picks).toEqual([])
  })

  it('stays a click while the pointer hardly moves', () => {
    const { el, drops, picks } = area()
    el.dispatchEvent(pointer('pointerdown', 100, 20))
    window.dispatchEvent(pointer('pointermove', 103, 20))
    window.dispatchEvent(pointer('pointerup', 103, 20))
    el.dispatchEvent(pointer('click', 103, 20))
    expect(drops).toEqual([])
    expect(picks).toEqual(['tab'])
  })

  it('does nothing when it is let go outside the page, or on Escape', () => {
    const { el, drops } = area()
    el.dispatchEvent(pointer('pointerdown', 100, 20))
    window.dispatchEvent(pointer('pointermove', 400, 20))
    window.dispatchEvent(pointer('pointerup', 400, 20))
    el.dispatchEvent(pointer('pointerdown', 100, 20))
    window.dispatchEvent(pointer('pointermove', 400))
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    window.dispatchEvent(pointer('pointerup', 400))
    expect(drops).toEqual([])
  })
})

describe('the line between the halves', () => {
  it('moves with the arrow keys, keeps room for both, and a double click makes them equal', async () => {
    const wrapper = mount(SplitLine, { props: { modelValue: 65 } })
    await wrapper.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([66])
    await wrapper.trigger('dblclick')
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([50])
  })

  it('only changes the columns of the page while it is dragged, and says where it stands once let go', async () => {
    const wrapper = mount(SplitLine, { props: { modelValue: 50 }, attachTo: document.body })
    const line = wrapper.element as HTMLElement
    const page = line.parentElement!
    page.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500)
    line.setPointerCapture = () => {}
    const send = (type: string, clientX: number) => line.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }))
    send('pointerdown', 500)
    send('pointermove', 600)
    expect(page.style.gridTemplateColumns).toContain('60fr')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    send('pointerup', 600)
    expect(wrapper.emitted('update:modelValue')).toEqual([[60]])
    wrapper.unmount()
    expect(page.style.gridTemplateColumns).toBe('')
  })
})
