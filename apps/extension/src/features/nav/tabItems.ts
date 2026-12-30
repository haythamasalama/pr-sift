import type { Component } from 'vue'
import type { ReviewTab } from './reviewTabs'

export interface FixedTab {
  key: 'code' | 'pulls'
  label: string
  /** A word for the narrow bar on the side. */
  short: string
  icon: Component
  href: string
  count?: number
}

export interface OpenTab extends ReviewTab {
  key: string
  /** `#482`, with the repository in front of it on the list of all repositories. */
  number: string
  href: string
}

export interface TabsProps {
  /** Missing on github.com/pulls. */
  repo: { owner: string; repo: string } | null
  fixed: FixedTab[]
  open: OpenTab[]
  current: string
}

export type TabsEmits = {
  pick: [tab: FixedTab | OpenTab]
  close: [tab: OpenTab]
  /** The pointer is on the tab, so its page can start loading. */
  near: [tab: FixedTab]
}
