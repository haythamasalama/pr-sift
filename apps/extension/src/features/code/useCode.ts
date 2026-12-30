import { shallowRef } from 'vue'
import type { CodePage } from '@pr-sift/core'
import { ConnectionError } from '../../lib/net'
import { problemOf, type Problem } from '../review/problem'
import type { CodeSpot } from '../nav/views'
import { firstPlace, type Place } from './place'
import { loadTree, repoKey, takeTree, type CodeTree } from './source'

// Closing PR Sift and opening it again on the same page goes back to the same file, at once.
const KEEP = 4
const kept = new Map<string, { tree: CodeTree; place: Place }>()

export const forgetCode = () => kept.clear()

/** The file or folder a page of GitHub's is on, or null when it is on another branch than `tree`. */
function pathOn({ ref, defaultBranch }: CodeTree, { rest }: CodePage): string | null {
  if (!rest) return ref === defaultBranch ? '' : null
  if (rest === ref) return ''
  return rest.startsWith(ref + '/') ? rest.slice(ref.length + 1) : null
}

export function useCode(first: CodeSpot) {
  let page = first.page
  const key = `${repoKey(page)}/${page.kind}/${page.rest}@${first.ref ?? ''}`
  const tree = shallowRef<CodeTree | null>(null)
  const place = shallowRef<Place>({ kind: 'folder', path: '' })
  const status = shallowRef<'loading' | 'ready' | 'error'>('loading')
  const problem = shallowRef<Problem | null>(null)
  /** The branch asked for here. Before that the page says which one. */
  let branch = first.ref ?? ''
  /** Where to be once the list that is on its way has come. */
  let wanted = first.place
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
      const goal = wanted ?? (tree.value ? place.value : firstPlace(next))
      wanted = undefined
      if (tree.value?.at !== next.at || tree.value.ref !== next.ref) tree.value = next
      place.value = goal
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
    const known = tree.value || page !== first.page ? undefined : kept.get(key)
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
    wanted = { ...place.value, line: undefined }
    return load()
  }

  /** Goes to a place named from outside. Only another branch asks GitHub for its files. */
  async function visit(to: CodeSpot) {
    const now = tree.value
    if (now && status.value === 'ready') {
      if (to.ref === now.ref && to.place) return open(to.place)
      const path = to.ref ? null : pathOn(now, to.page)
      if (path !== null) return open(firstPlace({ ...now, path }))
    }
    wanted = to.place
    page = to.page
    branch = to.ref ?? ''
    // Without a branch by itself, the page's address holds it and the path in one, and the list says which is which.
    if (!branch) tree.value = null
    return load()
  }

  /** Whether the panel opened somewhere else than its page, because that is where it was left. */
  function resumed(): boolean {
    if (first.ref || !tree.value) return false
    const path = pathOn(tree.value, first.page)
    if (path === null) return true
    const own = firstPlace({ ...tree.value, path })
    return own.kind !== place.value.kind || own.path !== place.value.path
  }

  function lostConnection() {
    if (status.value !== 'loading') return
    problem.value = problemOf(new ConnectionError('offline'))
    status.value = 'error'
  }

  return { tree, place, status, problem, open, load, visit, resumed, switchBranch, lostConnection }
}
