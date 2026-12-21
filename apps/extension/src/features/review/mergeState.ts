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

// Only a pull request that can merge waits for nothing more. Conflicts and drafts can clear from GitHub's own page (a
// conflict resolved in the web editor, Ready for review), so those keep being asked about, at the slow end.
export const isSettled = (readiness: MergeReadiness) => readiness === 'ready'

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

export interface PollOptions<T> {
  fetch: () => Promise<T>
  onState: (state: T) => void
  /** Stops asking once this holds, until the next kick. */
  settled?: () => boolean
  delays?: number[]
  maxPolls?: number
}

// GitHub's page updates its merge box live, but the API answer PR Sift got when it loaded goes stale. This keeps asking
// while the state can still change, pauses in a hidden tab, and stops once it settles or runs out of tries.
export function pollState<T>({
  fetch,
  onState,
  settled = () => false,
  delays = POLL_DELAYS,
  maxPolls = MAX_POLLS,
}: PollOptions<T>): MergeStatePoll {
  let timer = 0
  let attempt = 0
  let stopped = false
  let inFlight: Promise<void> | null = null

  const schedule = () => {
    window.clearTimeout(timer)
    if (stopped || document.hidden || attempt >= maxPolls || settled()) return
    timer = window.setTimeout(() => void tick(), delays[Math.min(attempt, delays.length - 1)])
  }

  const tick = (): Promise<void> => {
    window.clearTimeout(timer)
    if (stopped) return Promise.resolve()
    inFlight ??= (async () => {
      attempt++
      try {
        const state = await fetch()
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

export const pollMergeState = (pr: PrRef, current: () => MergeReadiness, onState: (state: MergeState) => void): MergeStatePoll =>
  pollState({ fetch: () => fetchMergeState(pr), onState, settled: () => isSettled(current()) })
