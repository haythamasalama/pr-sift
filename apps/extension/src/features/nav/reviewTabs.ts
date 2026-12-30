import { shallowRef } from 'vue'
import type { StatusTone } from '@pr-sift/core'
import { prKey, type PrRef } from '../../lib/types'

export interface ReviewTab {
  pr: PrRef
  title: string
  /** Viewed files, of all the files in the pull request. Zero of zero until it has loaded. */
  done: number
  total: number
  branch?: string
  /** Whether it can be merged, or what stands in the way. */
  state?: { label: string; tone: StatusTone }
}

export type ReviewFacts = Partial<Omit<ReviewTab, 'pr'>>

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

  function open(pr: PrRef, title = '') {
    if (at(pr) >= 0) return
    set([...tabs.value, { pr, title, done: 0, total: 0 }].slice(-MOST))
  }

  function update(pr: PrRef, facts: ReviewFacts) {
    if (at(pr) >= 0) set(tabs.value.map((tab) => (prKey(tab.pr) === prKey(pr) ? { ...tab, ...facts } : tab)))
  }

  /** Puts another pull request in a tab's place, as Previous and Next do. */
  function replace(old: PrRef, pr: PrRef, title = '') {
    if (at(old) < 0 || at(pr) >= 0) return open(pr, title)
    set(tabs.value.map((tab) => (prKey(tab.pr) === prKey(old) ? { pr, title, done: 0, total: 0 } : tab)))
  }

  const close = (pr: PrRef) => set(tabs.value.filter((tab) => prKey(tab.pr) !== prKey(pr)))

  return { tabs, open, update, replace, close }
}

export type ReviewTabs = ReturnType<typeof useReviewTabs>
