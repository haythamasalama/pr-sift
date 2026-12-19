import { mergeReadiness, type MergeReadiness } from '@pr-sift/core'
import { gh } from './github'
import type { PrRef } from '../../lib/types'

export interface MergeState {
  mergeableState?: string
  readiness: MergeReadiness
  headSha: string
}

export async function fetchMergeState(pr: PrRef): Promise<MergeState> {
  const pull = await gh<{ mergeable_state?: string; head: { sha: string } }>(`/repos/${pr.owner}/${pr.repo}/pulls/${pr.number}`)
  return { mergeableState: pull.mergeable_state, readiness: mergeReadiness(pull.mergeable_state), headSha: pull.head.sha }
}

// Only these states wait for nothing but a person: GitHub moves every other one by itself once a check finishes, a
// review lands or it has worked out the merge after a push.
export const isSettled = (readiness: MergeReadiness) => readiness === 'ready' || readiness === 'conflicts' || readiness === 'draft'

// Quick at first, since GitHub usually settles within seconds of a push or a finished check, then slower so a pull
// request that waits for a review costs one cheap request every half minute.
export const POLL_DELAYS = [1500, 2500, 4000, 6000, 10_000, 15_000, 20_000, 30_000]
export const MAX_POLLS = 40

export interface MergeStatePoll {
  /** Start asking again from the quick end, for example after a load or when GitHub's own button changes. */
  kick(): void
  /** Ask at once. */
  now(): Promise<void>
  stop(): void
}

// GitHub's page updates its merge box live, but the API answer PR Sift got when it loaded goes stale. This keeps asking
// while the state can still change on its own, pauses in a hidden tab, and stops once it settles.
export function pollMergeState(pr: PrRef, current: () => MergeReadiness, onState: (state: MergeState) => void): MergeStatePoll {
  let timer = 0
  let attempt = 0
  let stopped = false
  let inFlight: Promise<void> | null = null

  const schedule = () => {
    window.clearTimeout(timer)
    if (stopped || document.hidden || attempt >= MAX_POLLS || isSettled(current())) return
    timer = window.setTimeout(() => void tick(), POLL_DELAYS[Math.min(attempt, POLL_DELAYS.length - 1)])
  }

  const tick = (): Promise<void> => {
    window.clearTimeout(timer)
    if (stopped) return Promise.resolve()
    inFlight ??= (async () => {
      attempt++
      try {
        const state = await fetchMergeState(pr)
        if (!stopped) onState(state)
      } catch {
        // A failed request just waits for the next round.
      } finally {
        inFlight = null
      }
      schedule()
    })()
    return inFlight
  }

  const onVisibility = () => {
    if (document.hidden) window.clearTimeout(timer)
    else {
      attempt = 0
      schedule()
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  return {
    kick() {
      attempt = 0
      schedule()
    },
    now() {
      attempt = 0
      return tick()
    },
    stop() {
      stopped = true
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
