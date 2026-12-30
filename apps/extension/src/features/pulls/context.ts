import { inject, type InjectionKey, type Ref } from 'vue'
import type { MergeMethod, PullFilterPick, PullItem, PullLabel, ReviewEvent } from '@pr-sift/core'
import type { PullView } from './usePullView'
import type { Outcome } from './usePulls'

/** What every row needs from the list. Kept once here, so a long list doesn't watch the settings once per row. */
export interface PullListContext {
  me: Ref<string | undefined>
  now: Ref<number>
  /** False once GitHub's answer shows that nothing here runs CI. */
  ci: Ref<boolean>
  view: Ref<PullView>
  method: Ref<MergeMethod>
  outcomes: Ref<Map<string, Outcome>>
  pickMethod: (method: MergeMethod) => void
  open: (pull: PullItem) => void
  /** Narrows the list to a label, an author or a status clicked on a row. */
  pick: (filter: PullFilterPick) => void
  selected: Ref<Set<string>>
  select: (pulls: PullItem[], on: boolean) => void
  prefetch: (pull: PullItem) => void
  reviewed: (pull: PullItem, event: ReviewEvent) => void
  labelled: (pull: PullItem, label: PullLabel, on: boolean) => void
  finished: (pull: PullItem, outcome: Outcome) => void
}

export const pullListKey: InjectionKey<PullListContext> = Symbol('pull-list')

export function usePullList(): PullListContext {
  const context = inject(pullListKey)
  if (!context) throw new Error('Pull request rows need a list around them.')
  return context
}
