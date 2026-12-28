import { onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { useOnline } from '@vueuse/core'
import { passes, type Problem } from './problem'

export const SLOW_AFTER = 8000
export const RETRY_EVERY = 15_000

export interface ConnectionTarget {
  status: Ref<'loading' | 'ready' | 'error'>
  problem: Ref<Problem | null>
  load: (options: { quiet: boolean }) => Promise<void>
  lostConnection: () => void
  /** The connection is back and the review is on screen. */
  onBack: () => void
}

/** Follows the internet connection while a review loads: says when it is slow, and tries again when it can work. */
export function useConnection({ status, problem, load, lostConnection, onBack }: ConnectionTarget) {
  const online = useOnline()
  const slow = shallowRef(false)
  let slowTimer = 0
  let busy = false

  watch(
    status,
    (value) => {
      window.clearTimeout(slowTimer)
      slow.value = false
      if (value === 'loading') slowTimer = window.setTimeout(() => (slow.value = true), SLOW_AFTER)
    },
    { immediate: true },
  )

  watch(online, (value) => {
    if (!value) lostConnection()
    else if (problem.value && passes(problem.value)) void load({ quiet: false })
    else if (status.value === 'ready') onBack()
  })

  // The browser reports a lost Wi-Fi, but not a router without internet, so that case is tried again on a timer. The
  // message stays on screen meanwhile, so it doesn't flicker between a skeleton and the same error.
  const retryTimer = window.setInterval(async () => {
    if (busy || document.hidden || !online.value || status.value !== 'error' || !problem.value || !passes(problem.value)) return
    busy = true
    try {
      await load({ quiet: true })
    } finally {
      busy = false
    }
  }, RETRY_EVERY)

  onScopeDispose(() => {
    window.clearTimeout(slowTimer)
    window.clearInterval(retryTimer)
  })

  return { online, slow }
}
