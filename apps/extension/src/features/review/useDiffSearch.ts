import { computed, provide, shallowRef, type Ref } from 'vue'
import { refDebounced } from '@vueuse/core'
import { findInDiff, findNames, parsePatch, type DiffRow } from '@pr-sift/core'
import type { PrFile } from '../../lib/types'
import { MIN_QUERY } from '../code/useCodeSearch'
import { foundKey, lineKey, type FileMatch } from '../diff/found'

export interface DiffHit {
  path: string
  matches: FileMatch[]
}

// What these hold is not words, so nobody looks for any in them.
const MEDIA = /\.(png|jpe?g|gif|webp|avif|ico|icns|bmp|tiff?|woff2?|ttf|otf|eot|mp[34]|webm|mov|wav|ogg|m4a)$/i

const rowsOf = new WeakMap<PrFile, DiffRow[]>()
function search(file: PrFile, words: string): FileMatch[] {
  if (!file.patch) return []
  let rows = rowsOf.get(file)
  if (!rows) rowsOf.set(file, (rows = parsePatch(file.patch)))
  return findInDiff(rows, words).map((match) => ({ ...match, path: file.filename }))
}

/**
 * Finds words in the changes of a review. Everything is here already, so GitHub is asked nothing. The box over the files looks in
 * `all`, whatever is viewed or filtered out, and keeps the files that the filters leave, `kept`, apart from the rest. The bar walks
 * the files `shown` on the page. A word that is somewhere else, or may be, is never just "No results".
 */
export function useDiffSearch(all: Ref<PrFile[]>, kept: Ref<PrFile[]>, shown: Ref<PrFile[]>) {
  const words = shallowRef('')
  const settled = refDebounced(words, 120)
  const searching = computed(() => !!settled.value.trim())
  const named = computed(() => (searching.value ? findNames(all.value, settled.value) : []))
  const everyHit = computed<DiffHit[] | null>(() => {
    const wanted = settled.value.trim()
    if (wanted.length < MIN_QUERY) return null
    return all.value.map((file) => ({ path: file.filename, matches: search(file, wanted) })).filter((hit) => hit.matches.length)
  })
  const names = (files: PrFile[]) => new Set(files.map((file) => file.filename))
  const keptNames = computed(() => names(kept.value))
  const hits = computed(() => everyHit.value?.filter((hit) => keptNames.value.has(hit.path)) ?? null)
  const hiddenHits = computed(() => everyHit.value?.filter((hit) => !keptNames.value.has(hit.path)) ?? [])
  /** Files that changed and whose text GitHub did not send, or not all of it. */
  const unread = computed(() => all.value.filter((file) => file.unread && !MEDIA.test(file.filename)).map((file) => file.filename))

  /** What the bar looks for, and where its walk stands. Null while it is closed. */
  const finding = shallowRef<{ words: string; path: string; row: number; col: number } | null>(null)
  const findingFor = computed(() => finding.value?.words ?? '')
  const found = computed(() => (findingFor.value ? shown.value.flatMap((file) => search(file, findingFor.value)) : []))
  /** How often the words stand in files that are not on the page. */
  const elsewhere = computed(() => {
    if (findingFor.value.trim().length < MIN_QUERY) return 0
    const onPage = names(shown.value)
    return all.value.reduce((sum, file) => sum + (onPage.has(file.filename) ? 0 : search(file, findingFor.value).length), 0)
  })
  const order = computed(() => new Map(all.value.map((file, i) => [file.filename, i])))
  /** The first match from where the walk stands, which is another one once its file has left the page. */
  const at = computed(() => {
    const from = finding.value
    if (!from || !found.value.length) return -1
    const start = order.value.get(from.path) ?? 0
    const next = found.value.findIndex((match) => {
      const files = (order.value.get(match.path) ?? 0) - start
      return files > 0 || (!files && (match.row - from.row || match.col - from.col) >= 0)
    })
    return Math.max(0, next)
  })
  const now = computed(() => found.value[at.value] ?? null)

  /** Looks for the words from a place on, and stands on the first one. */
  function start(words: string, { path, row, col }: Pick<FileMatch, 'path' | 'row' | 'col'>) {
    finding.value = { words, path, row, col }
    if (now.value) finding.value = { words, path: now.value.path, row: now.value.row, col: now.value.col }
  }
  function step(by: 1 | -1) {
    const from = finding.value
    if (!from || !now.value) return
    const here = now.value.path === from.path && now.value.row === from.row && now.value.col === from.col
    const { length } = found.value
    start(from.words, found.value[(at.value + (by === 1 && !here ? 0 : by) + length) % length]!)
  }
  const stop = () => (finding.value = null)

  provide(foundKey, {
    length: computed(() => findingFor.value.length),
    matches: computed(() => {
      const byFile = new Map<string, Map<string, FileMatch[]>>()
      for (const match of found.value) {
        const lines = byFile.get(match.path) ?? new Map<string, FileMatch[]>()
        byFile.set(match.path, lines.set(lineKey(match), [...(lines.get(lineKey(match)) ?? []), match]))
      }
      return byFile
    }),
    now,
  })

  return { words, settled, searching, named, hits, hiddenHits, unread, finding, findingFor, found, elsewhere, at, now, start, step, stop }
}
