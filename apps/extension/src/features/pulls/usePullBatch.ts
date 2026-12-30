import { shallowRef } from 'vue'
import type { PullItem } from '@pr-sift/core'

export interface BatchProblem {
  pull: PullItem
  text: string
}

/**
 * Runs one action over the ticked pull requests, one at a time: GitHub refuses a burst of changes. `act` throws when it
 * did not work, and may return something to say about one that did. What failed stays in `left`, to try again.
 */
export function usePullBatch(pulls: PullItem[], act: (pull: PullItem) => Promise<string | void>, say: (error: unknown) => string) {
  const left = shallowRef(pulls)
  const busy = shallowRef(false)
  const problems = shallowRef<BatchProblem[]>([])
  const sameRepo = new Set(pulls.map((pull) => `${pull.owner}/${pull.repo}`)).size === 1
  const nameOf = (pull: PullItem) => (sameRepo ? '#' : `${pull.repo}#`) + pull.number

  /** `stops` says when going on is pointless, such as a token that stopped working. */
  async function run(stops: (error: unknown) => boolean = () => false): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    const failed: PullItem[] = []
    const said: BatchProblem[] = []
    const queue = [...left.value]
    while (queue.length) {
      const pull = queue.shift()!
      try {
        const note = await act(pull)
        if (note) said.push({ pull, text: note })
      } catch (e) {
        failed.push(pull)
        said.push({ pull, text: say(e) })
        if (stops(e)) failed.push(...queue.splice(0))
      }
    }
    busy.value = false
    left.value = failed
    problems.value = said
    return !said.length
  }

  return { left, busy, problems, nameOf, run }
}
