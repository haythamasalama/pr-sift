import { shallowRef } from 'vue'
import type { CodePage } from '@pr-sift/core'
import { ConnectionError } from '../../lib/net'
import { problemOf, type Problem } from '../review/problem'
import { firstPlace, type Place } from './place'
import { loadTree, repoKey, takeTree, type CodeTree } from './source'

// Closing PR Sift and opening it again on the same page goes back to the same file, at once.
const KEEP = 4
const kept = new Map<string, { tree: CodeTree; place: Place }>()

export const forgetCode = () => kept.clear()

export function useCode(page: CodePage) {
  const key = `${repoKey(page)}/${page.kind}/${page.rest}`
  const tree = shallowRef<CodeTree | null>(null)
  const place = shallowRef<Place>({ kind: 'folder', path: '' })
  const status = shallowRef<'loading' | 'ready' | 'error'>('loading')
  const problem = shallowRef<Problem | null>(null)
  /** Set once a branch is picked here. Before that the page says which one. */
  let branch = ''
  let runs = 0

  function keep() {
    if (!tree.value) return
    kept.delete(key)
    kept.set(key, { tree: tree.value, place: place.value })
    if (kept.size > KEEP) kept.delete(kept.keys().next().value!)
  }

  function open(next: Place) {
    place.value = next
    keep()
  }

  async function run(ask: () => Promise<CodeTree>, quiet: boolean) {
    const mine = ++runs
    if (!quiet) {
      status.value = 'loading'
      problem.value = null
    }
    try {
      const next = await ask()
      if (mine !== runs) return
      const first = !tree.value
      if (tree.value?.at !== next.at || tree.value.ref !== next.ref) tree.value = next
      if (first) place.value = firstPlace(next)
      problem.value = null
      status.value = 'ready'
      keep()
    } catch (e) {
      // A list that is already on screen stays when a newer one can't be read.
      if (mine !== runs || (quiet && status.value === 'ready')) return
      problem.value = problemOf(e)
      status.value = 'error'
    }
  }

  /** With `quiet`, what is on screen stays until the load succeeds. */
  function load({ quiet = false } = {}) {
    if (branch) return run(() => loadTree(page, { kind: 'tree', rest: branch }), quiet)
    const known = tree.value ? undefined : kept.get(key)
    if (known) {
      tree.value = known.tree
      place.value = known.place
      status.value = 'ready'
      if (known.tree.ref !== known.tree.defaultBranch || page.rest) branch = known.tree.ref
      return run(() => loadTree(page, { kind: 'tree', rest: known.tree.ref }), true)
    }
    return run(() => takeTree(page), quiet)
  }

  function switchBranch(name: string) {
    branch = name
    place.value = { ...place.value, line: undefined }
    return load()
  }

  function lostConnection() {
    if (status.value !== 'loading') return
    problem.value = problemOf(new ConnectionError('offline'))
    status.value = 'error'
  }

  return { tree, place, status, problem, open, load, switchBranch, lostConnection }
}
