import { shallowRef } from 'vue'
import type { StatusTone } from '@pr-sift/core'
import { prKey, type PrRef } from '../../lib/types'
import type { RepoRef } from '../code/source'

export interface ReviewTab {
  pr: PrRef
  title: string
  /** Whose list it was opened from. Null is the list of all repositories. Missing when it was opened from a link. */
  from?: RepoRef | null
  /** Viewed files, of all the files in the pull request. Zero of zero until it has loaded. */
  done: number
  total: number
  branch?: string
  /** Whether it can be merged, or what stands in the way. */
  state?: { label: string; tone: StatusTone }
}

export type ReviewFacts = Partial<Omit<ReviewTab, 'pr' | 'from'>>

const KEY = 'pr-sift:tabs'
const MOST = 12

const isTab = (tab: Partial<ReviewTab> | null): tab is ReviewTab =>
  !!tab?.pr && typeof tab.pr.owner === 'string' && typeof tab.pr.repo === 'string' && Number.isInteger(tab.pr.number)

function stored(): ReviewTab[] {
  try {
    const tabs: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
    return Array.isArray(tabs) ? tabs.filter(isTab) : []
  } catch {
    return []
  }
}

/** The reviews open in this browser tab. They last as long as it does, through reloads and GitHub's own pages. */
export function useReviewTabs() {
  const tabs = shallowRef<ReviewTab[]>(stored())
  const at = (pr: PrRef) => tabs.value.findIndex((tab) => prKey(tab.pr) === prKey(pr))

  function set(next: ReviewTab[]) {
    tabs.value = next
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Storage can be full or blocked. The tabs still work until the page reloads.
    }
  }

  const change = (pr: PrRef, to: Partial<ReviewTab>) =>
    set(tabs.value.map((tab) => (prKey(tab.pr) === prKey(pr) ? { ...tab, ...to } : tab)))

  /** Opened again from another list, a tab goes back to that one. */
  function open(pr: PrRef, title = '', from?: RepoRef | null) {
    if (at(pr) < 0) set([...tabs.value, { pr, title, from, done: 0, total: 0 }].slice(-MOST))
    else if (from !== undefined) change(pr, { from })
  }

  function update(pr: PrRef, facts: ReviewFacts) {
    if (at(pr) >= 0) change(pr, facts)
  }

  /** Puts another pull request in a tab's place, as Previous and Next do. */
  function replace(old: PrRef, pr: PrRef, title = '', from?: RepoRef | null) {
    if (at(old) < 0 || at(pr) >= 0) return open(pr, title, from)
    set(tabs.value.map((tab) => (prKey(tab.pr) === prKey(old) ? { pr, title, from, done: 0, total: 0 } : tab)))
  }

  const close = (pr: PrRef) => set(tabs.value.filter((tab) => prKey(tab.pr) !== prKey(pr)))

  const find = (pr: PrRef) => tabs.value[at(pr)]

  return { tabs, find, open, update, replace, close }
}

export type ReviewTabs = ReturnType<typeof useReviewTabs>
