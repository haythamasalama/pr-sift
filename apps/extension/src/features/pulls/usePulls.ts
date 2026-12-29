import { computed, onScopeDispose, shallowRef } from 'vue'
import { withLabel, withMyReview, type PullItem, type PullLabel, type PullState } from '@pr-sift/core'
import { pullListKey, type PullListRef } from '../../lib/types'
import { problemOf, type Problem } from '../review/problem'
import { PAGE_SIZE, loadPullStates, loadPulls, type PageRequest, type PullPage } from './github'
import { cachePulls, readCachedPulls } from './pullCache'

export type Outcome = { kind: 'merged'; sha: string } | { kind: 'closed' }

const PREFETCH_AGE = 20_000
// GitHub works out whether a pull request can merge only once someone asks, and answers UNKNOWN meanwhile.
const ASK_AGAIN = [2500, 7000]
const STALE_AFTER = 60_000

interface Request {
  at: number
  page: Promise<PullPage>
  states: Promise<Map<string, PullState>>
}

function request(list: PullListRef, page: PageRequest = {}): Request {
  const result = { at: Date.now(), page: loadPulls(list, page), states: loadPullStates(list, page) }
  // Each is awaited later, and only one of them may be.
  result.page.catch(() => undefined)
  result.states.catch(() => undefined)
  return result
}

let prefetched: (Request & { key: string }) | null = null
const recent = (list: PullListRef) =>
  prefetched && prefetched.key === pullListKey(list) && Date.now() - prefetched.at < PREFETCH_AGE ? prefetched : null

/** Starts loading a list before it opens, while the pointer is on the PR Sift button. */
export function prefetchPulls(list: PullListRef) {
  if (!recent(list)) prefetched = { key: pullListKey(list), ...request(list) }
}

function takePrefetched(list: PullListRef): Request | null {
  const found = recent(list)
  prefetched = null
  return found
}

export function usePulls(list: PullListRef) {
  const page = shallowRef<PullPage | null>(null)
  const at = shallowRef(0)
  const loading = shallowRef(false)
  const loadingMore = shallowRef(false)
  const problem = shallowRef<Problem | null>(null)
  const outcomes = shallowRef(new Map<string, Outcome>())
  let run = 0
  let timer = 0
  let settling = 0
  let disposed = false

  const pulls = computed(() => page.value?.pulls ?? [])

  onScopeDispose(() => {
    disposed = true
    run++
    window.clearTimeout(timer)
  })

  const save = () => page.value && void cachePulls(list, { ...page.value, at: at.value })

  /** Keeps a row's place, and the state it already shows while its commit is the same, so refreshing never flashes. */
  function withKnown(fresh: PullItem[]): PullItem[] {
    const known = new Map(pulls.value.map((pull) => [pull.url, pull]))
    return fresh.map((pull) => {
      const old = known.get(pull.url)
      if (!old) return pull
      // The search that says what waits for you can lag behind a review sent a moment ago.
      return { ...pull, held: old.held, waiting: pull.waiting && !old.held, state: old.headSha === pull.headSha ? old.state : undefined }
    })
  }

  function applyStates(states: Map<string, PullState>, asked: Set<string>) {
    if (!page.value) return
    page.value = {
      ...page.value,
      pulls: pulls.value.map((pull) => (asked.has(pull.url) ? { ...pull, state: states.get(pull.url) ?? pull.state ?? {} } : pull)),
    }
    save()
  }

  async function settleStates(id: number, first: Promise<Map<string, PullState>>, asked: Set<string>, again: PageRequest, attempt = 0) {
    const states = await first.catch(() => new Map<string, PullState>())
    if (id !== run) return
    applyStates(states, asked)
    if (attempt >= ASK_AGAIN.length || ![...states.values()].some((state) => state.mergeable === 'UNKNOWN')) return
    timer = window.setTimeout(() => {
      if (id === run) void settleStates(id, loadPullStates(list, again), asked, again, attempt + 1)
    }, ASK_AGAIN[attempt])
  }

  async function refresh() {
    const id = ++run
    window.clearTimeout(timer)
    loading.value = true
    const size = { first: Math.max(PAGE_SIZE, pulls.value.length) }
    const wanted = (!page.value && takePrefetched(list)) || request(list, size)
    try {
      const fresh = await wanted.page
      if (id !== run) return
      const asked = new Set(fresh.pulls.map((pull) => pull.url))
      const last = fresh.pulls.at(-1)?.updatedAt ?? ''
      // One request returns at most 100, so rows loaded further down stay.
      const tail = fresh.next ? pulls.value.filter((pull) => !asked.has(pull.url) && pull.updatedAt < last) : []
      const next = tail.length ? page.value?.next : fresh.next
      page.value = { ...fresh, next, pulls: [...withKnown(fresh.pulls), ...tail] }
      at.value = Date.now()
      problem.value = null
      void settleStates(id, wanted.states, asked, size)
    } catch (e) {
      if (id === run) problem.value = problemOf(e)
    } finally {
      if (id === run) loading.value = false
    }
  }

  async function start() {
    const cached = await readCachedPulls(list)
    if (disposed) return
    if (cached && !page.value) {
      const { at: when, ...rest } = cached
      page.value = { ...rest, pulls: rest.pulls.map((pull) => ({ ...pull, held: false })) }
      at.value = when
    }
    await refresh()
  }

  async function more() {
    const after = page.value?.next
    if (!after || loadingMore.value) return
    const id = run
    loadingMore.value = true
    try {
      const wanted = request(list, { after })
      const next = await wanted.page
      if (id !== run || !page.value) return
      const seen = new Set(pulls.value.map((pull) => pull.url))
      const added = next.pulls.filter((pull) => !seen.has(pull.url))
      page.value = { ...page.value, total: next.total, next: next.next, pulls: [...pulls.value, ...added] }
      void settleStates(id, wanted.states, new Set(added.map((pull) => pull.url)), { after })
    } catch (e) {
      if (id === run) problem.value = problemOf(e)
    } finally {
      loadingMore.value = false
    }
  }

  function reviewed(pull: PullItem, review: Parameters<typeof withMyReview>[1]) {
    if (!page.value) return
    page.value = { ...page.value, pulls: pulls.value.map((p) => (p.url === pull.url ? withMyReview(p, review) : p)) }
    void refresh()
  }

  function labelled(pull: PullItem, label: PullLabel, on: boolean) {
    if (!page.value) return
    page.value = { ...page.value, pulls: pulls.value.map((p) => (p.url === pull.url ? withLabel(p, label, on) : p)) }
    save()
  }

  // The row says what happened to it until GitHub's next answer leaves it out.
  function finished(pull: PullItem, outcome: Outcome) {
    outcomes.value = new Map(outcomes.value).set(pull.url, outcome)
    // Closing several asks once, after the last.
    window.clearTimeout(settling)
    settling = window.setTimeout(() => !disposed && void refresh(), 1500)
  }

  function refreshIfStale() {
    if (page.value && !loading.value && Date.now() - at.value > STALE_AFTER) void refresh()
  }

  return { page, pulls, at, loading, loadingMore, problem, outcomes, start, refresh, refreshIfStale, more, reviewed, labelled, finished }
}
