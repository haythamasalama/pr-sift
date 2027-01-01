import { computed, shallowRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import { keepBoth, type Side } from '../nav/halves'
import { repoKey, type RepoRef } from './source'
import type { Place } from './place'

/** A file or a folder that is open in the code. */
export interface FileTab {
  kind: Place['kind']
  path: string
  /** Without this the tab is only for a look: the next file takes its place. At most one tab of a half is like that. */
  kept: boolean
}

/** One side of the page, with files of its own. Alone it has the whole page. */
export interface Half {
  /** Stays the same while the half moves from one side to the other. */
  id: number
  tabs: readonly FileTab[]
  place: Place
}

export type Spot = Pick<Place, 'kind' | 'path'>
export const samePath = (a: Spot, b: Spot) => a.kind === b.kind && a.path === b.path

const MOST = 20

const isSpot = (spot: Partial<Spot> | null | undefined): spot is Spot =>
  (spot?.kind === 'file' || spot?.kind === 'folder') && typeof spot.path === 'string'
const isTab = (tab: Partial<FileTab> | null): tab is FileTab => typeof tab?.kept === 'boolean' && isSpot(tab)

interface Stored {
  halves: { tabs: FileTab[]; on: Spot }[]
  now: number
  at: number
}

function stored(key: string): { halves: Half[]; now: number; at: number } {
  const fresh = { halves: [{ id: 0, tabs: [], place: { kind: 'folder' as const, path: '' } }], now: 0, at: 50 }
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Partial<Stored> | null
    const halves = (saved?.halves ?? [])
      .slice(0, 2)
      .map((half) => ({ tabs: half.tabs.filter(isTab), on: half.on }))
      .filter((half) => half.tabs.length)
      .map(({ tabs, on }, id): Half => ({ id, tabs, place: isSpot(on) ? { kind: on.kind, path: on.path } : tabs[0]! }))
    if (!halves.length) return fresh
    return { halves, now: saved?.now === 1 && halves[1] ? 1 : 0, at: keepBoth(Number(saved?.at) || 50) }
  } catch {
    return fresh
  }
}

/** What is open in a repository's code, on one side or on two. It lasts as long as the browser tab, through reloads. */
export function useFileTabs(repo: RepoRef) {
  const key = `pr-sift:files:${repoKey(repo)}`
  const start = stored(key)
  const halves = shallowRef<readonly Half[]>(start.halves)
  /** The half that was pressed last. The address, the keys and the files in the sidebar follow it. */
  const now = shallowRef(start.now)
  /** How much of the width the left half has, in percent. */
  const at = shallowRef(start.at)
  let ids = start.halves.length

  const half = (id = now.value) => halves.value.find((h) => h.id === id) ?? halves.value[0]!
  const other = (id = now.value) => halves.value.find((h) => h.id !== id)
  const isSplit = computed(() => halves.value.length > 1)

  function save() {
    const kept: Stored = {
      halves: halves.value.map(({ tabs, place }) => ({ tabs: [...tabs], on: { kind: place.kind, path: place.path } })),
      now: halves.value.indexOf(half()),
      at: at.value,
    }
    try {
      sessionStorage.setItem(key, JSON.stringify(kept))
    } catch {
      // Storage can be full or blocked. The tabs still work until the page reloads.
    }
  }
  watch([halves, now, refDebounced(at, 300)], save, { flush: 'sync' })

  const change = (id: number, next: Partial<Half>) => (halves.value = halves.value.map((h) => (h.id === id ? { ...h, ...next } : h)))
  const has = (tabs: readonly FileTab[], spot: Spot) => tabs.some((tab) => samePath(tab, spot))
  const keptTab = ({ kind, path }: Spot): FileTab => ({ kind, path, kept: true })

  /** A place came on screen in the half in use. Without a tab of its own it takes the one that is only for a look. */
  function show(place: Place) {
    const { id, tabs } = half()
    if (has(tabs, place)) return void change(id, { place })
    const tab = { kind: place.kind, path: place.path, kept: false }
    const next = tabs.every((other) => other.kept) ? [...tabs, tab].slice(-MOST) : tabs.map((other) => (other.kept ? other : tab))
    change(id, { place, tabs: next })
  }

  function keep(spot: Spot, id = now.value) {
    const { tabs } = half(id)
    if (!has(tabs, spot)) change(id, { tabs: [...tabs, keptTab(spot)].slice(-MOST) })
    else if (tabs.some((tab) => samePath(tab, spot) && !tab.kept))
      change(id, { tabs: tabs.map((tab) => (samePath(tab, spot) ? keptTab(tab) : tab)) })
  }

  /** The tab beside one, which is where to go when that one closes. */
  function beside(spot: Spot, id: number): FileTab | undefined {
    const { tabs } = half(id)
    const from = tabs.findIndex((tab) => samePath(tab, spot))
    return tabs[from + 1] ?? tabs[from - 1]
  }

  /** Takes a tab out of a half, which goes on with the one beside it. A half without tabs is gone. */
  function take(spot: Spot, id: number) {
    const { tabs, place } = half(id)
    const next = beside(spot, id)
    if (!next && !isSplit.value) return
    if (!next) {
      halves.value = halves.value.filter((h) => h.id !== id)
      if (now.value === id) now.value = half().id
      return
    }
    change(id, {
      tabs: tabs.filter((tab) => !samePath(tab, spot)),
      place: samePath(spot, place) ? { kind: next.kind, path: next.path } : place,
    })
  }

  /** Puts a tab at a place in a row, its own or the other one, and on screen there. */
  function move(spot: Spot, from: number, to: number, index = Infinity) {
    const target = half(to)
    const before = target.tabs.slice(0, index).filter((tab) => !samePath(tab, spot))
    const after = target.tabs.slice(index === Infinity ? MOST : index).filter((tab) => !samePath(tab, spot))
    const source = half(from)
    const place = samePath(source.place, spot) ? source.place : { kind: spot.kind, path: spot.path }
    change(to, { tabs: [...before, keptTab(spot), ...after].slice(-MOST), place })
    now.value = to
    if (from !== to) take(spot, from)
  }

  /** Opens a second half with a tab in it. With `copy`, or when it is the only one, the tab stays where it was too. */
  function split(spot: Spot, side: Side, { copy = false } = {}) {
    const from = half()
    if (isSplit.value) return
    const added: Half = {
      id: ids++,
      tabs: [keptTab(spot)],
      place: samePath(from.place, spot) ? from.place : { kind: spot.kind, path: spot.path },
    }
    at.value = 50
    halves.value = side === 'left' ? [added, from] : [from, added]
    now.value = added.id
    if (!copy && has(from.tabs, spot) && from.tabs.length > 1) take(spot, from.id)
  }

  /** One half again. What was open in the closed one goes on in the other. */
  function join(closed: number) {
    const stays = other(closed)
    if (!stays) return
    const added = half(closed).tabs.filter((tab) => !has(stays.tabs, tab))
    halves.value = [{ ...stays, tabs: [...stays.tabs, ...added.map(keptTab)].slice(0, MOST) }]
    now.value = stays.id
  }

  return { halves, now, at, isSplit, half, other, show, keep, take, move, split, join }
}

export type FileTabs = ReturnType<typeof useFileTabs>
