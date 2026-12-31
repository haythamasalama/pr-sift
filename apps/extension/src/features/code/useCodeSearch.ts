import { onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { matchingLines, type LineMatch } from '@pr-sift/core'
import { problemOf, type Problem } from '../review/problem'
import { inBatches, readFile, searchCode, type CodeTree, type RepoRef } from './source'

export interface CodeHit {
  path: string
  /** Null while the file is being read. Empty when it could not be. */
  matches: LineMatch[] | null
}

export const MIN_QUERY = 2
// GitHub answers ten code searches a minute, so typing waits for a pause.
export const SEARCH_PAUSE = 700
const READ_AT_ONCE = 6

/** Finds words inside the files: GitHub says which files hold them, and the lines come from the files themselves. */
export function useCodeSearch(repo: RepoRef, tree: Ref<CodeTree | null>, query: Ref<string>) {
  const hits = shallowRef<CodeHit[]>([])
  const status = shallowRef<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const problem = shallowRef<Problem | null>(null)
  /** Files GitHub found, when that is more than it lists. */
  const beyond = shallowRef(0)
  /** The words the results are for. */
  const searched = shallowRef('')
  const answers = new Map<string, Awaited<ReturnType<typeof searchCode>>>()
  let runs = 0
  let timer = 0

  function reset() {
    hits.value = []
    beyond.value = 0
    problem.value = null
  }

  async function search() {
    window.clearTimeout(timer)
    const mine = ++runs
    const words = query.value.trim()
    const from = tree.value
    reset()
    searched.value = words
    if (words.length < MIN_QUERY || !from) return void (status.value = 'idle')
    status.value = 'loading'
    try {
      const answer = answers.get(words) ?? (await searchCode(repo, words))
      answers.set(words, answer)
      if (mine !== runs) return
      const here = new Set(from.files.map((f) => f.filename))
      const paths = answer.paths.filter((path) => here.has(path)).sort((a, b) => a.localeCompare(b))
      hits.value = paths.map((path) => ({ path, matches: null }))
      beyond.value = answer.total > answer.paths.length ? answer.total : 0
      status.value = 'ready'
      await inBatches(paths, READ_AT_ONCE, async (path) => {
        if (mine !== runs) return
        const content = await readFile(repo, from, path).catch(() => null)
        if (mine !== runs) return
        const matches = content?.kind === 'text' ? matchingLines(content.lines, words) : []
        // GitHub also matches parts of words and other branches. A file that was read and has no such line is not a result.
        hits.value =
          content && !matches.length
            ? hits.value.filter((hit) => hit.path !== path)
            : hits.value.map((hit) => (hit.path === path ? { path, matches } : hit))
      })
    } catch (e) {
      if (mine !== runs) return
      problem.value = problemOf(e)
      status.value = 'error'
      if (problem.value.kind === 'limit')
        timer = window.setTimeout(() => void search(), Math.max(1000, (problem.value.until ?? 0) - Date.now()))
    }
  }

  watch([query, tree], () => {
    runs++
    window.clearTimeout(timer)
    reset()
    if (query.value.trim().length < MIN_QUERY) return void (status.value = 'idle')
    status.value = 'loading'
    timer = window.setTimeout(() => void search(), SEARCH_PAUSE)
  })
  onScopeDispose(() => {
    runs++
    window.clearTimeout(timer)
  })

  return { hits, status, problem, beyond, searched, search }
}
