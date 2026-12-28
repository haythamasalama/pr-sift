import { computed, shallowRef } from 'vue'
import type { PullGrouping, PullScope } from '@pr-sift/core'
import { storageGet, storageSet } from '../../lib/extension'

// How the lists look: which details a row shows, how roomy it is, how it is grouped and which groups are folded.
// Every list on this computer shares it.
export type PullDetail = 'labels' | 'author' | 'branch' | 'time' | 'size' | 'comments' | 'checks' | 'review'
export type PullDensity = 'comfortable' | 'compact'

export interface PullView {
  shown: Record<PullDetail, boolean>
  density: PullDensity
  grouping: Record<PullScope, PullGrouping>
  folded: string[]
}

export const DEFAULT_VIEW: PullView = {
  shown: { labels: true, author: true, branch: false, time: true, size: true, comments: true, checks: true, review: true },
  density: 'comfortable',
  grouping: { repo: 'none', all: 'repo' },
  folded: [],
}

export const GROUPINGS: Record<PullScope, { value: PullGrouping; label: string }[]> = {
  repo: [
    { value: 'none', label: 'None' },
    { value: 'author', label: 'Author' },
    { value: 'status', label: 'Status' },
  ],
  all: [
    { value: 'none', label: 'None' },
    { value: 'owner', label: 'Owner' },
    { value: 'repo', label: 'Repository' },
    { value: 'status', label: 'Status' },
  ],
}

const KEY = 'pullView'

function read(stored: Partial<PullView> | undefined): PullView {
  const grouping = (scope: PullScope) =>
    GROUPINGS[scope].find((g) => g.value === stored?.grouping?.[scope])?.value ?? DEFAULT_VIEW.grouping[scope]
  return {
    shown: { ...DEFAULT_VIEW.shown, ...stored?.shown },
    density: stored?.density === 'compact' ? 'compact' : 'comfortable',
    grouping: { repo: grouping('repo'), all: grouping('all') },
    folded: Array.isArray(stored?.folded) ? stored.folded : [],
  }
}

export function usePullView() {
  const view = shallowRef(DEFAULT_VIEW)

  async function load() {
    view.value = read(await storageGet<Partial<PullView>>(KEY))
  }

  function change(next: Partial<PullView>) {
    view.value = { ...view.value, ...next }
    void storageSet({ [KEY]: view.value })
  }

  const hidden = computed(
    () => (Object.keys(DEFAULT_VIEW.shown) as PullDetail[]).filter((d) => DEFAULT_VIEW.shown[d] && !view.value.shown[d]).length,
  )
  const showsDefault = computed(() =>
    (Object.keys(DEFAULT_VIEW.shown) as PullDetail[]).every((d) => DEFAULT_VIEW.shown[d] === view.value.shown[d]),
  )

  return {
    view,
    hidden,
    showsDefault,
    load,
    show: (detail: PullDetail, on: boolean) => change({ shown: { ...view.value.shown, [detail]: on } }),
    setDensity: (density: PullDensity) => change({ density }),
    groupBy: (scope: PullScope, how: PullGrouping) => change({ grouping: { ...view.value.grouping, [scope]: how } }),
    fold(keys: string[], on: boolean) {
      const others = view.value.folded.filter((key) => !keys.includes(key))
      change({ folded: on ? [...others, ...keys] : others })
    },
    resetShown: () => change({ shown: DEFAULT_VIEW.shown }),
  }
}

export type PullViewStore = ReturnType<typeof usePullView>
