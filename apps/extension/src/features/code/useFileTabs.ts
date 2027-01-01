import { shallowRef } from 'vue'
import { repoKey, type RepoRef } from './source'
import type { Place } from './place'

/** A file or a folder that is open in the code. */
export interface FileTab {
  kind: Place['kind']
  path: string
  /** Without this the tab is only for a look: the next file takes its place. At most one tab is like that. */
  kept: boolean
}

const MOST = 20

const isTab = (tab: Partial<FileTab> | null): tab is FileTab =>
  (tab?.kind === 'file' || tab?.kind === 'folder') && typeof tab.path === 'string' && typeof tab.kept === 'boolean'

function stored(key: string): FileTab[] {
  try {
    const tabs: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    return Array.isArray(tabs) ? tabs.filter(isTab) : []
  } catch {
    return []
  }
}

type Spot = Pick<Place, 'kind' | 'path'>
const same = (a: Spot, b: Spot) => a.kind === b.kind && a.path === b.path

/** What is open in a repository's code. It lasts as long as the browser tab, through reloads. */
export function useFileTabs(repo: RepoRef) {
  const key = `pr-sift:files:${repoKey(repo)}`
  const tabs = shallowRef<FileTab[]>(stored(key))
  const at = (place: Spot) => tabs.value.findIndex((tab) => same(tab, place))

  function set(next: FileTab[]) {
    tabs.value = next
    try {
      sessionStorage.setItem(key, JSON.stringify(next))
    } catch {
      // Storage can be full or blocked. The tabs still work until the page reloads.
    }
  }

  const add = (tab: FileTab) => set([...tabs.value, tab].slice(-MOST))

  /** A place came on screen. Without a tab of its own it takes the one that is only for a look. */
  function show({ kind, path }: Spot) {
    if (at({ kind, path }) >= 0) return
    const tab = { kind, path, kept: false }
    if (tabs.value.every((other) => other.kept)) add(tab)
    else set(tabs.value.map((other) => (other.kept ? other : tab)))
  }

  function keep({ kind, path }: Spot) {
    const tab = { kind, path, kept: true }
    if (at(tab) < 0) add(tab)
    else if (!tabs.value[at(tab)]!.kept) set(tabs.value.map((other) => (same(other, tab) ? tab : other)))
  }

  /** Returns the tab beside it, which is where to go when the closed one was on screen. */
  function close(place: Spot): FileTab | undefined {
    const from = at(place)
    if (from < 0) return undefined
    set(tabs.value.filter((_, i) => i !== from))
    return tabs.value[from] ?? tabs.value[from - 1]
  }

  return { tabs, show, keep, close }
}
