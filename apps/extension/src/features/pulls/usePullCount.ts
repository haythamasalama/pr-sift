import { computed, onScopeDispose, shallowReactive, shallowRef, watch } from 'vue'
import { pullListKey, type PullListRef } from '../../lib/types'
import { countPulls } from './github'
import { readCachedPulls } from './pullCache'

/**
 * How many pull requests are open, for the tab that leads to them. It is known before the list is ever opened. `list` is
 * the one the tab leads to now, and each keeps its own number.
 */
export function usePullCount(list: () => PullListRef) {
  const known = shallowReactive(new Map<string, number>())
  const key = computed(() => pullListKey(list()))
  /** The list whose number is on its way. */
  const asked = shallowRef('')
  let run = 0
  onScopeDispose(() => run++)

  async function ask() {
    const id = ++run
    const [at, of] = [list(), key.value]
    asked.value = of
    // Without an answer the tab keeps the number it had, or shows none.
    const fresh = await countPulls(at).catch(() => undefined)
    if (id !== run) return
    if (fresh !== undefined) known.set(of, fresh)
    asked.value = ''
  }

  async function start() {
    const [at, of] = [list(), key.value]
    const asking = ask()
    const cached = await readCachedPulls(at)
    if (cached && !known.has(of)) known.set(of, cached.total)
    await asking
  }
  watch(key, (of) => {
    if (!known.has(of)) void start()
  })

  /** The list itself says how many there are, so an answer still on its way is no longer needed. */
  function set(total: number, of = key.value) {
    known.set(of, total)
    if (asked.value !== of) return
    run++
    asked.value = ''
  }

  return {
    count: computed(() => known.get(key.value)),
    counting: computed(() => asked.value === key.value),
    start,
    ask,
    set,
  }
}
