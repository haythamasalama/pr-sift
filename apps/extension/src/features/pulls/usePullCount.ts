import { onScopeDispose, shallowRef } from 'vue'
import type { PullListRef } from '../../lib/types'
import { countPulls } from './github'
import { readCachedPulls } from './pullCache'

/** How many pull requests are open, for the tab that leads to them. It is known before the list is ever opened. */
export function usePullCount(list: PullListRef) {
  const count = shallowRef<number>()
  const counting = shallowRef(false)
  let run = 0
  onScopeDispose(() => run++)

  async function ask() {
    const id = ++run
    counting.value = true
    // Without an answer the tab keeps the number it had, or shows none.
    const fresh = await countPulls(list).catch(() => undefined)
    if (id !== run) return
    count.value = fresh ?? count.value
    counting.value = false
  }

  async function start() {
    const asked = ask()
    const cached = await readCachedPulls(list)
    count.value ??= cached?.total
    await asked
  }

  /** The list itself says how many there are, so an answer still on its way is no longer needed. */
  function set(total: number) {
    run++
    count.value = total
    counting.value = false
  }

  return { count, counting, start, ask, set }
}
