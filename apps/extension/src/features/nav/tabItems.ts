import type { Component } from 'vue'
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
  /** `#482`, with the repository in front of it on the list of all repositories. */
  number: string
  href: string
}

export interface TabsProps {
  /** The repository of the tab on screen. Missing on the list of all repositories. */
  repo: { owner: string; repo: string } | null
  /** PR Sift was opened on the list of all repositories, so one of them has a way back to it. */
  ofAll?: boolean
  fixed: FixedTab[]
  open: OpenTab[]
  current: string
}

export type TabsEmits = {
  pick: [tab: FixedTab | OpenTab]
  close: [tab: OpenTab]
  all: []
  /** The pointer is on the tab, so its page can start loading. */
  near: [tab: FixedTab]
}

/** "feat(review): browse code" reads as "Browse code". With the prefix, every title starts with the same words. */
export function shortTitle(title: string) {
  const words = title.replace(/^[a-z]+(\([^)]*\))?!?:\s*/, '')
  return words.slice(0, 1).toUpperCase() + words.slice(1)
}
