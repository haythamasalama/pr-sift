import { shallowRef } from 'vue'
import { fetchProbe, loadPr, takePrefetched, type Loaded } from './pull'
import { cachePr, readCachedPr } from './prCache'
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

export function compareFiles(before: PrFile[], after: PrFile[]): RefreshSummary {
  const old = new Map(before.map((f) => [f.filename, f.hash]))
  const now = new Set(after.map((f) => f.filename))
  const changedNames = after.filter((f) => old.has(f.filename) && old.get(f.filename) !== f.hash).map((f) => f.filename)
  const addedNames = after.filter((f) => !old.has(f.filename)).map((f) => f.filename)
  return {
    changed: changedNames.length,
    added: addedNames.length,
    removed: [...old.keys()].filter((name) => !now.has(name)).length,
    changedNames,
    addedNames,
  }
}

export function usePullRequest() {
  const files = shallowRef<PrFile[]>([])
  const info = shallowRef<PrInfo | null>(null)
  const via = shallowRef<Via>('session')
  const status = shallowRef<'loading' | 'ready' | 'error'>('loading')
  const error = shallowRef('')
  const signature = shallowRef('')
  const headSha = shallowRef('')
  /** The review shows a saved copy and the fresh one has different changes, waiting for a refresh. */
  const outdated = shallowRef(false)
  let current = ''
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

  async function load(pr: PrRef) {
    const key = prKey(pr)
    current = key
    pending = null
    outdated.value = false
    status.value = 'loading'
    error.value = ''
    const fresh = takePrefetched(pr) ?? loadPr(pr)
    fresh.catch(() => undefined)
    const cached = await readCachedPr(pr)
    if (current !== key) return
    if (cached) {
      apply(cached)
      status.value = 'ready'
    }
    try {
      const result = await fresh
      if (current !== key) return
      void cachePr(pr, result)
      if (!cached || result.via !== cached.via) {
        apply(result)
        status.value = 'ready'
      } else if (result.signature === cached.signature) {
        info.value = result.info
        headSha.value = result.headSha
      } else {
        info.value = result.info
        pending = result
        pendingAt = Date.now()
        outdated.value = true
      }
    } catch (e) {
      if (current !== key || cached) return
      error.value = e instanceof Error ? e.message : String(e)
      status.value = 'error'
    }
  }

  async function hasUpdate(pr: PrRef): Promise<boolean> {
    if (status.value !== 'ready') return false
    if (outdated.value) return true
    try {
      const probe = await fetchProbe(pr, via.value)
      if (probe.state && info.value && probe.state !== info.value.state) info.value = { ...info.value, state: probe.state }
      // The page's head commit catches a push even when the diff answer was served from a cache.
      const newHead = Boolean(probe.headSha && headSha.value && probe.headSha !== headSha.value)
      return newHead || probe.signature !== signature.value
    } catch {
      return false
    }
  }

  /** Loads the new version without showing it, so the review can say what a refresh will change. */
  async function peek(pr: PrRef): Promise<RefreshSummary | null> {
    try {
      if (!pending || Date.now() - pendingAt > PENDING_FRESH_MS) {
        pending = await loadPr(pr)
        pendingAt = Date.now()
      }
      return compareFiles(files.value, pending.files)
    } catch {
      return null
    }
  }

  async function refresh(pr: PrRef): Promise<RefreshSummary | null> {
    try {
      const result = pending && Date.now() - pendingAt <= PENDING_FRESH_MS ? pending : await loadPr(pr)
      pending = null
      outdated.value = false
      const summary = compareFiles(files.value, result.files)
      apply(result)
      void cachePr(pr, result)
      return summary
    } catch {
      return null
    }
  }

  return { files, info, via, status, error, headSha, outdated, load, hasUpdate, peek, refresh }
}
