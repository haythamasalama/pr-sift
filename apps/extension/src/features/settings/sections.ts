export type SettingsSectionId =
  | 'general'
  | 'github'
  | 'token'
  | 'merging'
  | 'review'
  | 'files'
  | 'hidden'
  | 'filters'
  | 'appearance'
  | 'style'
  | 'code-colors'
  | 'tree'
  | 'ai'
  | 'about'

export type PreviewArea = 'toolbar' | 'filters' | 'sidebar' | 'files' | 'actions' | 'all' | 'none'

export const sectionElementId = (id: SettingsSectionId) => `settings-section-${id}`

export type SettingsTab = 'general' | 'files' | 'appearance' | 'ai' | 'about'

export const SETTINGS_TABS: { id: SettingsTab; label: string; beta?: boolean }[] = [
  { id: 'general', label: 'General' },
  { id: 'files', label: 'Filters' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'ai', label: 'MCP', beta: true },
  { id: 'about', label: 'About' },
]

export const TAB_OF: Record<SettingsSectionId, SettingsTab> = {
  general: 'general',
  github: 'general',
  token: 'general',
  merging: 'general',
  review: 'general',
  files: 'files',
  hidden: 'files',
  filters: 'files',
  appearance: 'appearance',
  style: 'appearance',
  'code-colors': 'appearance',
  tree: 'appearance',
  ai: 'ai',
  about: 'about',
}
