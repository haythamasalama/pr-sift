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
  /** `#482`, with the repository in front of it when it is not the one PR Sift was opened on. */
  number: string
  href: string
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
  current: string
}

export type TabsEmits = {
  pick: [tab: FixedTab | OpenTab]
  close: [tab: OpenTab]
  back: []
  /** The pointer is on the tab, so its page can start loading. */
  near: [tab: FixedTab]
}

/** "feat(review): browse code" reads as "Browse code". With the prefix, every title starts with the same words. */
export function shortTitle(title: string) {
  const words = title.replace(/^[a-z]+(\([^)]*\))?!?:\s*/, '')
  return words.slice(0, 1).toUpperCase() + words.slice(1)
}
