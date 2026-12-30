import { onMounted, watch, type ShallowRef } from 'vue'
import { canAnimate } from '../../lib/motion'

const TIME = 240
const EASE = 'cubic-bezier(.3, .8, .3, 1)'

interface Spot {
  left: number
  right: number
  top: number
  bottom: number
  round: string
}

/** Slides the white under the chosen tab (`.ps-slab`) from the last tab to this one, so a move reads as one shape moving. */
export function useSlide(root: Readonly<ShallowRef<HTMLElement | null>>, current: () => string) {
  let last: { key: string; spot: Spot } | null = null
  const slab = () => root.value?.querySelector<HTMLElement>('.ps-slab') ?? null

  function spotOf(el: HTMLElement): Spot {
    const outer = root.value!.getBoundingClientRect()
    // The interface size scales the page, and a style is in the page's own pixels.
    const scale = outer.width / root.value!.offsetWidth || 1
    const box = el.parentElement!.getBoundingClientRect()
    return {
      left: (box.left - outer.left) / scale,
      right: (box.right - outer.left) / scale,
      top: (box.top - outer.top) / scale,
      bottom: (box.bottom - outer.top) / scale,
      round: getComputedStyle(el).borderRadius,
    }
  }

  function move() {
    const el = slab()
    const was = last
    last = el ? { key: current(), spot: spotOf(el) } : null
    if (!el || !was || !last || was.key === last.key || !canAnimate(el)) return
    const [from, to] = [was.spot, last.spot]
    el.animate(
      [
        {
          left: `${from.left - to.left}px`,
          right: `${to.right - from.right}px`,
          top: `${from.top - to.top}px`,
          bottom: `${to.bottom - from.bottom}px`,
          borderRadius: from.round,
        },
        { left: '0px', right: '0px', top: '0px', bottom: '0px', borderRadius: to.round },
      ],
      { duration: TIME, easing: EASE },
    )
  }

  onMounted(move)
  watch(current, move, { flush: 'post' })
}
