import { onBeforeUnmount, shallowRef } from 'vue'

export type Side = 'left' | 'right'

/** The line between two halves never leaves less than this much of the width to either, in percent. */
const LEAST = 34
export const keepBoth = (at: number) => Math.min(100 - LEAST, Math.max(LEAST, at))

/** Where a half stands in the page, with the line `at` percent from the left. */
export const halfStyle = (side: Side, at: number) => (side === 'left' ? { right: `${100 - at}%` } : { left: `${at}%` })

export interface Dragged<T> {
  tab: T
  /** In percent of the area, so the page's zoom does not matter. */
  x: number
  y: number
  /** The half under the pointer. */
  side?: Side
}

/** A pointer that moved less is still a click. */
const SLACK = 6

/** Dragging a tab onto one half of an area. A press that does not move stays a click. */
export function useTabDrag<T>(options: { area: () => HTMLElement | null; at: () => number; drop: (tab: T, side: Side) => void }) {
  const dragged = shallowRef<Dragged<T> | null>(null)
  let stop = () => {}

  function grab(event: PointerEvent, tab: T) {
    // With Control a press is a right click on a Mac.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    stop()
    const from = { x: event.clientX, y: event.clientY }

    const move = (e: PointerEvent) => {
      if (!dragged.value && Math.hypot(e.clientX - from.x, e.clientY - from.y) < SLACK) return
      const box = options.area()?.getBoundingClientRect()
      if (!box?.width || !box.height) return
      const x = ((e.clientX - box.left) / box.width) * 100
      const y = ((e.clientY - box.top) / box.height) * 100
      const over = x >= 0 && x <= 100 && y >= 0 && y <= 100
      dragged.value = { tab, x, y, side: over ? (x < options.at() ? 'left' : 'right') : undefined }
    }
    const up = () => {
      const last = dragged.value
      stop()
      if (!last) return
      // The browser sends the click of this press next, which would open the tab instead.
      const swallow = (e: Event) => {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, true))
      if (last.side) options.drop(last.tab, last.side)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !dragged.value) return
      e.preventDefault()
      e.stopImmediatePropagation()
      stop()
    }
    stop = () => {
      dragged.value = null
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('keydown', key, true)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('keydown', key, true)
  }
  onBeforeUnmount(() => stop())

  return { dragged, grab }
}
