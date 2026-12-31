import { computed, onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { nameSpots, type NameSpot } from '@pr-sift/core'
import { problemOf, type Problem } from '../review/problem'
import { inBatches, readFile, searchCode, type CodeTree, type RepoRef } from './source'

export interface Use extends NameSpot {
  path: string
}

const READ_AT_ONCE = 6

/**
 * Where a function or a class is defined and used. GitHub says which files hold the name, and the files themselves say how.
 * The file it was pressed in needs no search, so what is in there shows at once.
 */
export function useUses(repo: RepoRef, tree: Ref<CodeTree | null>) {
  const name = shallowRef('')
  const found = shallowRef<Use[]>([])
  const status = shallowRef<'loading' | 'ready' | 'error'>('ready')
  const problem = shallowRef<Problem | null>(null)
  /** Files GitHub found, when that is more than it lists. */
  const beyond = shallowRef(0)
  const answers = new Map<string, Awaited<ReturnType<typeof searchCode>>>()
  let runs = 0
  let timer = 0
  let asked = Promise.resolve()

  const definitions = computed(() => {
    const sure = found.value.filter((use) => use.kind === 'definition')
    return sure.length ? sure : found.value.filter((use) => use.kind === 'perhaps')
  })
  const uses = computed(() => found.value.filter((use) => use.kind === 'use'))

  function clear() {
    runs++
    window.clearTimeout(timer)
    name.value = ''
    found.value = []
    beyond.value = 0
    problem.value = null
    status.value = 'ready'
  }

  async function run(wanted: string, from: string) {
    const mine = ++runs
    const at = tree.value
    if (!at) return
    status.value = 'loading'
    problem.value = null
    const read = async (path: string) => {
      const content = await readFile(repo, at, path).catch(() => null)
      if (mine !== runs || content?.kind !== 'text') return
      const spots = nameSpots(content.lines, path, wanted).map((spot) => ({ ...spot, path }))
      const others = found.value.filter((use) => use.path !== path)
      if (spots.length) found.value = [...others, ...spots].sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line || a.col - b.col)
    }
    try {
      await read(from)
      const answer = answers.get(wanted) ?? (await searchCode(repo, wanted))
      answers.set(wanted, answer)
      if (mine !== runs) return
      const here = new Set(at.files.map((f) => f.filename))
      beyond.value = answer.total > answer.paths.length ? answer.total : 0
      const paths = answer.paths.filter((path) => path !== from && here.has(path))
      await inBatches(paths, READ_AT_ONCE, async (path) => {
        if (mine === runs) await read(path)
      })
      if (mine === runs) status.value = 'ready'
    } catch (e) {
      if (mine !== runs) return
      problem.value = problemOf(e)
      status.value = 'error'
      if (problem.value.kind === 'limit')
        timer = window.setTimeout(() => void run(wanted, from), Math.max(1000, (problem.value.until ?? 0) - Date.now()))
    }
  }

  let last = ''
  /** Resolves once every file was read, or it failed. */
  function look(wanted: string, from: string): Promise<void> {
    const known = last === from || found.value.some((use) => use.path === from)
    if (wanted === name.value && status.value !== 'error' && known) return asked
    clear()
    name.value = wanted
    last = from
    return (asked = run(wanted, from))
  }
  const retry = () => (asked = run(name.value, last))

  watch(() => tree.value?.at, clear)
  onScopeDispose(clear)

  return { name, definitions, uses, status, problem, beyond, look, retry, clear }
}
