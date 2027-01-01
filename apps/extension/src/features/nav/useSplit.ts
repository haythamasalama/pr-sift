import { computed, shallowRef, watch, type Ref } from 'vue'
import { prKey, type PrRef } from '../../lib/types'
import type { Side } from './halves'
import type { ReviewTab } from './reviewTabs'
import type { View } from './views'

/** Two reviews beside each other. A side without one asks which tab goes there. */
export type Pair = Record<Side, PrRef | null>

const KEY = 'pr-sift:split'
const same = (a: PrRef | null | undefined, b: PrRef | null | undefined) => !!a && !!b && prKey(a) === prKey(b)
export const otherSide = (side: Side): Side => (side === 'left' ? 'right' : 'left')

function stored(tabs: ReviewTab[]): Pair | null {
  try {
    const pair = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<Pair> | null
    const open = (pr?: PrRef | null) => tabs.find((tab) => same(tab.pr, pr))?.pr
    const left = open(pair?.left)
    const right = open(pair?.right)
    return left && right && !same(left, right) ? { left, right } : null
  } catch {
    return null
  }
}

/**
 * Which two tabs share the page. They stay together while another tab is on screen, and the one of them that was pressed
 * last is the view: the address, the keys and the files in the sidebar follow it.
 */
export function useSplit(
  view: Readonly<Ref<View | null>>,
  tabs: Readonly<Ref<ReviewTab[]>>,
  go: (to: View, how?: { replace?: boolean }) => void,
) {
  const pair = shallowRef<Pair | null>(stored(tabs.value))
  /** How much of the width the left side has, in percent. */
  const at = shallowRef(50)

  const sideOf = (pr: PrRef): Side | undefined => (same(pair.value?.left, pr) ? 'left' : same(pair.value?.right, pr) ? 'right' : undefined)
  const now = computed(() => (view.value?.kind === 'review' ? view.value.pr : null))
  const on = computed(() => !!now.value && !!sideOf(now.value))
  const gap = computed<Side | undefined>(() =>
    !pair.value ? undefined : !pair.value.left ? 'left' : !pair.value.right ? 'right' : undefined,
  )

  // Going from one half to the other, or to what joins it, is no step to take back.
  const show = (pr: PrRef) => go({ kind: 'review', pr }, { replace: !!now.value })

  /** Puts a tab on a side. What is on screen keeps the other one. */
  function put(pr: PrRef, side: Side) {
    const before = on.value || gap.value ? pair.value : null
    if (!before) at.value = 50
    let rest = before ? before[otherSide(side)] : now.value
    // A tab that moves to the other side changes places with what was there.
    if (same(rest, pr)) rest = before ? before[side] : null
    pair.value = side === 'left' ? { left: pr, right: rest } : { left: rest, right: pr }
    show(pr)
  }

  /** Halves the page and leaves the right side to be chosen. */
  function open() {
    if (!now.value) return
    at.value = 50
    pair.value = { left: now.value, right: null }
  }

  /** Each tab is on its own again, and the one in use stays on screen. */
  const apart = () => void (pair.value = null)

  /** Closes one side. The other has the page. */
  function leave(side: Side) {
    const stays = pair.value?.[otherSide(side)] ?? pair.value?.[side]
    apart()
    if (stays) show(stays)
  }

  const swap = () => pair.value && (pair.value = { left: pair.value.right, right: pair.value.left })

  watch(
    [view, tabs],
    () => {
      const { left, right } = pair.value ?? {}
      const closed = [left, right].some((pr) => pr && !tabs.value.some((tab) => same(tab.pr, pr)))
      // The list is where a tab for the empty side can come from. Anywhere else the person has moved on.
      const moved = gap.value && !on.value && view.value && view.value.kind !== 'pulls'
      if (closed || moved) apart()
    },
    { flush: 'sync' },
  )
  watch(pair, (next) => {
    try {
      if (next?.left && next.right) sessionStorage.setItem(KEY, JSON.stringify(next))
      else sessionStorage.removeItem(KEY)
    } catch {
      // Storage can be full or blocked. The split still works until the page reloads.
    }
  })

  return { pair, at, on, gap, sideOf, show, put, open, apart, leave, swap }
}
