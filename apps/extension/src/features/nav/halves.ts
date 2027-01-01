import { onBeforeUnmount, shallowRef, type ShallowRef } from 'vue'

export type Side = 'left' | 'right'

/** The line between two halves never leaves less than this much of the width to either, in percent. */
const LEAST = 34
export const keepBoth = (at: number) => Math.min(100 - LEAST, Math.max(LEAST, at))

/**
 * The page is a grid of two columns, and a half is an absolute element that stands in one of them. So a move of the line
 * changes one style on the page, and nothing inside the halves renders again or has its styles worked out again.
 */
export const halfStyle = (side: Side) => ({ gridColumn: side === 'left' ? '1 / 2' : '2 / 3' })
export const columns = (at: number) => `minmax(0, ${at}fr) minmax(0, ${100 - at}fr)`

export interface Dragged<T, P = unknown> {
  tab: T
  /** In percent of the area, so the page's zoom does not matter. Only what draws the tab under the pointer reads it. */
  spot: ShallowRef<{ x: number; y: number }>
  /** The half under the pointer. */
  side?: Side
  /** A place of the area's own under the pointer, such as one in a row of tabs. It goes before the half. */
  place?: P
}

/** A pointer that moved less is still a click. */
const SLACK = 6

/** Dragging a tab onto one half of an area. A press that does not move stays a click. */
export function useTabDrag<T, P = never>(options: {
  area: () => HTMLElement | null
  at: () => number
  /** Gives the same object for the same place, so the page is drawn again only when it changes. */
  place?: (event: PointerEvent, tab: T) => P | undefined
  drop: (tab: T, side: Side) => void
  dropAt?: (tab: T, place: P) => void
}) {
  const dragged = shallowRef<Dragged<T, P> | null>(null)
  let stop = () => {}

  function grab(event: PointerEvent, tab: T) {
    // With Control a press is a right click on a Mac.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    stop()
    const from = { x: event.clientX, y: event.clientY }
    const spot = shallowRef({ x: 0, y: 0 })
    let box: DOMRect | undefined

    const move = (e: PointerEvent) => {
      if (!dragged.value && Math.hypot(e.clientX - from.x, e.clientY - from.y) < SLACK) return
      box ??= options.area()?.getBoundingClientRect()
      if (!box?.width || !box.height) return
      const x = ((e.clientX - box.left) / box.width) * 100
      const y = ((e.clientY - box.top) / box.height) * 100
      const over = x >= 0 && x <= 100 && y >= 0 && y <= 100
      const place = over ? options.place?.(e, tab) : undefined
      const side = over && !place ? (x < options.at() ? 'left' : 'right') : undefined
      spot.value = { x, y }
      if (!dragged.value || dragged.value.side !== side || dragged.value.place !== place) dragged.value = { tab, spot, side, place }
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
      if (last.place) options.dropAt?.(last.tab, last.place)
      else if (last.side) options.drop(last.tab, last.side)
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
