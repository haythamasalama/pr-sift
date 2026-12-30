export * from '@pr-sift/core'

import type { MergeMethod } from '@pr-sift/core'

export type PullListRef = { scope: 'repo'; owner: string; repo: string } | { scope: 'all' }

export const pullListKey = (list: PullListRef | null) =>
  !list ? '' : list.scope === 'all' ? 'all' : `${list.owner}/${list.repo}`.toLowerCase()

export type DiffMode = 'unified' | 'split'

export type ExtState = 'include' | 'exclude'

export interface ExtChip {
  ext: string
  label: string
  count: number
  state?: ExtState
  custom: boolean
}

export interface Preset {
  name: string
  include: string[]
  includeHidden?: boolean
}

export type ThemeMode = 'system' | 'light' | 'dark'

export type ThemeStyle =
  | 'prsift'
  | 'github'
  | 'minimal'
  | 'mono'
  | 'soft'
  | 'catppuccin'
  | 'rose-pine'
  | 'tokyo-night'
  | 'nord'
  | 'everforest'
  | 'gruvbox'
  | 'solarized'

/** The file and folder icons. Plain is one grey icon for every file and one for every folder. */
export type FileIcons = 'soft' | 'material' | 'plain'

/** Where PR Sift's own tabs sit. A narrow window always has them on top. */
export type TabPlace = 'top' | 'side'

export interface Settings {
  presets: Preset[]
  hide: string[]
  hideStatuses: string[]
  customExtensions: string[]
  hiddenTypes: string[]
  reviewMode: boolean
  autoOpen: boolean
  diffView: DiffMode
  sidebarWidth: number
  theme: ThemeMode
  themeStyle: ThemeStyle
  codeTheme: string
  fileIcons: FileIcons
  tabPlace: TabPlace
  // Interface size in percent, and the code size in reviews in pixels. Both snap to fixed stops.
  uiScale: number
  codeSize: number
  treeIndent: number
  treeGuides: boolean
  mergeMethod: MergeMethod
  leaveOutCoAuthors: boolean
  removedCoAuthors: string[]
  keptCoAuthors: string[]
  showResolved: boolean
  sidebarCollapsed: boolean
  /** Lets an assistant on this computer read the open review and mark files, through the PR Sift MCP server. */
  assistantAccess: boolean
  assistant: 'claude-code' | 'codex' | 'cursor' | 'copilot' | 'claude' | 'chatgpt' | 'clipboard'
}
