import { computed, shallowRef, type Ref } from 'vue'
import { canActOnPull, type PullItem } from '@pr-sift/core'
import type { Outcome } from './usePulls'

/** The rows ticked for an action on all of them. A row a filter hides doesn't count, so nothing out of sight is ever changed. */
export function usePullSelection(visible: Ref<PullItem[]>, me: Ref<string | undefined>, outcomes: Ref<Map<string, Outcome>>) {
  const ticked = shallowRef(new Set<string>())
  const canSelect = (pull: PullItem) => canActOnPull(pull, me.value) && !outcomes.value.has(pull.url)
  const picked = computed(() => (ticked.value.size ? visible.value.filter((pull) => ticked.value.has(pull.url) && canSelect(pull)) : []))
  const selected = computed(() => new Set(picked.value.map((pull) => pull.url)))

  function select(pulls: PullItem[], on: boolean) {
    const next = new Set(ticked.value)
    for (const pull of pulls) {
      if (on && canSelect(pull)) next.add(pull.url)
      else next.delete(pull.url)
    }
    ticked.value = next
  }

  return { picked, selected, select, clear: () => (ticked.value = new Set()) }
}
