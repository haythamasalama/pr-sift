import type { Component } from 'vue'
import type { Side } from './halves'
import type { ReviewTab } from './reviewTabs'

export interface FixedTab {
  key: 'code' | 'pulls'
  label: string
  icon: Component
  href: string
  count?: number
  /** The count is on its way. */
  counting?: boolean
  /** Whose code it is, while the corner names something else. */
  title?: string
}

export interface OpenTab extends ReviewTab {
  key: string
  /** `#482`, with the repository in front of it when it is not the one PR Sift was opened on. */
  number: string
  href: string
}

/** The two tabs that share the page. A side without one is still to be chosen. */
export interface PairOfTabs extends Record<Side, OpenTab | null> {
  /** On screen now, and not behind another tab. */
  on: boolean
}

export interface BackTo {
  href: string
  /** The place it goes to, said on the button. */
  title: string
}

export interface TabsProps {
  /** The repository of the tab on screen. Missing on the list of all repositories. */
  repo: { owner: string; repo: string } | null
  /** Where the arrow before the name leads. Missing on the list of all repositories: nothing lies behind it. */
  back?: BackTo
  fixed: FixedTab[]
  open: OpenTab[]
  pair?: PairOfTabs
  current: string
  /** There is room for two tabs beside each other. */
  splits: boolean
  /** A tab is on its way to one side. */
  dragging: boolean
}

export type TabsEmits = {
  pick: [tab: FixedTab | OpenTab]
  close: [tab: OpenTab]
  back: []
  grab: [event: PointerEvent, tab: OpenTab]
  split: [tab: OpenTab, side: Side]
  swap: []
  apart: []
  /** The pointer is on the tab, so its page can start loading. */
  near: [tab: FixedTab]
}

/** The row of tabs: the pair stands where the first of its two was. */
export function rowsOf(open: OpenTab[], pair?: PairOfTabs): (OpenTab | PairOfTabs)[] {
  if (!pair) return open
  const inPair = (tab: OpenTab) => tab.key === pair.left?.key || tab.key === pair.right?.key
  const at = open.findIndex(inPair)
  return open.flatMap<OpenTab | PairOfTabs>((tab, i) => (i === at ? [pair] : inPair(tab) ? [] : [tab]))
}

/** "feat(review): browse code" reads as "Browse code". With the prefix, every title starts with the same words. */
export function shortTitle(title: string) {
  const words = title.replace(/^[a-z]+(\([^)]*\))?!?:\s*/, '')
  return words.slice(0, 1).toUpperCase() + words.slice(1)
}
