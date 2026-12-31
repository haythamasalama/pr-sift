import { shallowRef } from 'vue'
import type { PullItem } from '@pr-sift/core'

/** What it takes to name a pull request. */
type Named = Pick<PullItem, 'owner' | 'repo' | 'number'>

export interface BatchProblem<P> {
  pull: P
  text: string
}

/**
 * Runs one action over the ticked pull requests, one at a time: GitHub refuses a burst of changes. `act` throws when it
 * did not work, and may return something to say about one that did. What failed stays in `left`, to try again.
 */
export function usePullBatch<P extends Named>(pulls: P[], act: (pull: P) => Promise<string | void>, say: (error: unknown) => string) {
  const left = shallowRef(pulls)
  const busy = shallowRef(false)
  const problems = shallowRef<BatchProblem<P>[]>([])
  const sameRepo = new Set(pulls.map((pull) => `${pull.owner}/${pull.repo}`)).size === 1
  const nameOf = (pull: P) => (sameRepo ? '#' : `${pull.repo}#`) + pull.number

  /** `stops` says when going on is pointless, such as a token that stopped working. */
  async function run(stops: (error: unknown) => boolean = () => false): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    const failed: P[] = []
    const said: BatchProblem<P>[] = []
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
