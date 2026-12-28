import { shallowRef } from 'vue'
import { fetchProbe, loadPr, takePrefetched, type Loaded } from './pull'
import { cachePr, readCachedPr } from './prCache'
import { ConnectionError } from '../../lib/net'
import { problemOf, type Problem } from './problem'
import { prKey, type PrFile, type PrInfo, type PrRef, type Via } from '../../lib/types'

export interface RefreshSummary {
  changed: number
  added: number
  removed: number
  /** Files that are in both versions with different changes. */
  changedNames: string[]
  /** Files that only the new version has. */
  addedNames: string[]
}

/**
 * What `after` changes. A file without a readable diff, such as a picture, gets another fingerprint from the API than
 * from the page, so with `sameSource` off only the files that have a diff on both sides are compared.
 */
export function compareFiles(before: PrFile[], after: PrFile[], sameSource = true): RefreshSummary {
  const old = new Map(before.map((f) => [f.filename, f]))
  const now = new Set(after.map((f) => f.filename))
  const changedNames = after
    .filter((f) => {
      const was = old.get(f.filename)
      return was && was.hash !== f.hash && (sameSource || (was.patch && f.patch))
    })
    .map((f) => f.filename)
  const addedNames = after.filter((f) => !old.has(f.filename)).map((f) => f.filename)
  return {
    changed: changedNames.length,
    added: addedNames.length,
    removed: [...old.keys()].filter((name) => !now.has(name)).length,
    changedNames,
    addedNames,
  }
}

export const isEmpty = ({ changed, added, removed }: RefreshSummary) => !changed && !added && !removed

export function usePullRequest() {
  const files = shallowRef<PrFile[]>([])
  const info = shallowRef<PrInfo | null>(null)
  const via = shallowRef<Via>('session')
  const status = shallowRef<'loading' | 'ready' | 'error'>('loading')
  const problem = shallowRef<Problem | null>(null)
  const signature = shallowRef('')
  const headSha = shallowRef('')
  /** The review shows a saved copy and the fresh one has different changes, waiting for a refresh. */
  const outdated = shallowRef(false)
  let current = ''
  let runs = 0
  let pending: Loaded | null = null
  let pendingAt = 0
  // A version loaded ahead of a refresh is reused only while it is fresh, in case more was pushed since.
  const PENDING_FRESH_MS = 30_000

  function apply(result: Loaded) {
    files.value = result.files
    info.value = result.info
    via.value = result.via
    signature.value = result.signature
    headSha.value = result.headSha
  }

  const compare = (next: Loaded) => compareFiles(files.value, next.files, next.via === via.value)

  /** Takes a version whose files are the ones on screen: only the commit it belongs to is new. */
  function adopt(pr: PrRef, next: Loaded) {
    signature.value = next.signature
    if (next.headSha) headSha.value = next.headSha
    void cachePr(pr, { ...next, files: files.value })
  }

  function fail(e: unknown) {
    problem.value = problemOf(e)
    status.value = 'error'
  }

  /** The connection dropped: say so now instead of waiting for the request to give up. */
  function lostConnection() {
    if (status.value === 'loading') fail(new ConnectionError('offline'))
  }

  /** With `quiet`, what is on screen stays until the load succeeds or fails in another way. */
  async function load(pr: PrRef, { quiet = false } = {}) {
    const key = prKey(pr)
    const run = ++runs
    current = key
    pending = null
    outdated.value = false
    if (!quiet) {
      status.value = 'loading'
      problem.value = null
    }
    const fresh = takePrefetched(pr) ?? loadPr(pr)
    fresh.catch(() => undefined)
    const cached = await readCachedPr(pr)
    if (current !== key) return
    if (cached) {
      apply(cached)
      problem.value = null
      status.value = 'ready'
    }
    try {
      const result = await fresh
      // An earlier try that still gets through is welcome, unless a later one already did.
      if (current !== key || (run !== runs && status.value === 'ready')) return
      problem.value = null
      void cachePr(pr, result)
      if (!cached || result.via !== cached.via) {
        apply(result)
        status.value = 'ready'
      } else if (result.signature === cached.signature) {
        info.value = result.info
        headSha.value = result.headSha
      } else {
        info.value = result.info
        if (isEmpty(compare(result))) return adopt(pr, result)
        pending = result
        pendingAt = Date.now()
        outdated.value = true
      }
    } catch (e) {
      if (current !== key || run !== runs || cached) return
      fail(e)
    }
  }

  async function hasUpdate(pr: PrRef): Promise<boolean> {
    if (status.value !== 'ready') return false
    if (outdated.value) return true
    try {
      const probe = await fetchProbe(pr, via.value)
      if (probe.state && info.value && probe.state !== info.value.state) info.value = { ...info.value, state: probe.state }
      // A load on a poor connection can get the diff but not the page, which names the author, branches and head commit.
      if (info.value && !info.value.author && probe.info?.author) info.value = { ...probe.info, ...info.value }
      // The page's head commit catches a push even when the diff answer was served from a cache.
      const newHead = Boolean(probe.headSha && headSha.value && probe.headSha !== headSha.value)
      const changed = newHead || probe.signature !== signature.value
      if (!changed && !headSha.value && probe.headSha) headSha.value = probe.headSha
      return changed && (await filesChanged(pr))
    } catch {
      return false
    }
  }

  /**
   * A merge of the base branch, a rebase or a new commit message gives a new head with the same changes, and nobody
   * needs to refresh for that. When the new version can't be read, the next check asks again.
   */
  async function filesChanged(pr: PrRef): Promise<boolean> {
    const summary = await peek(pr)
    if (!summary || !pending) return false
    if (!isEmpty(summary)) return true
    // The other source names versions differently, so taking its name would look like a push at the next check.
    if (pending.via === via.value) adopt(pr, pending)
    pending = null
    return false
  }

  /** Loads the new version without showing it, so the review can say what a refresh will change. */
  async function peek(pr: PrRef): Promise<RefreshSummary | null> {
    try {
      if (!pending || Date.now() - pendingAt > PENDING_FRESH_MS) {
        pending = await loadPr(pr)
        pendingAt = Date.now()
      }
      return compare(pending)
    } catch {
      return null
    }
  }

  async function refresh(pr: PrRef): Promise<RefreshSummary | null> {
    try {
      const result = pending && Date.now() - pendingAt <= PENDING_FRESH_MS ? pending : await loadPr(pr)
      pending = null
      outdated.value = false
      const summary = compare(result)
      apply(result)
      void cachePr(pr, result)
      return summary
    } catch {
      return null
    }
  }

  return { files, info, via, status, problem, headSha, outdated, load, lostConnection, hasUpdate, peek, refresh }
}
