export * from '@pr-sift/core'

import type { ClaudeContextOptions, MergeMethod } from '@pr-sift/core'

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

export type ThemeStyle = 'prsift' | 'github' | 'minimal' | 'soft' | 'mono'

export interface Settings {
  presets: Preset[]
  hide: string[]
  hideStatuses: string[]
  customExtensions: string[]
  hiddenTypes: string[]
  reviewMode: boolean
  autoOpen: boolean
  /** Shows an "Open in PR Sift app" button on pull requests, for people who also use PR Sift for desktop. */
  desktopApp: boolean
  diffView: DiffMode
  sidebarWidth: number
  theme: ThemeMode
  themeStyle: ThemeStyle
  codeTheme: string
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
  assistant: 'claude-code' | 'codex' | 'cursor' | 'copilot' | 'claude' | 'chatgpt' | 'clipboard'
  claudeOpen: boolean
  claudeWidth: number
  claudeModel: string
  claudeEffort: ClaudeEffort
  claudeContext: ClaudeContextOptions
  claudeInstructions: string
}

export type ClaudeEffort = 'low' | 'medium' | 'high' | 'max'
