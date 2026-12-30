import type { Component } from 'vue'
import { Info, ListFilter, Palette, Settings2 } from '@lucide/vue'
import McpMark from '../../components/McpMark.vue'
import type { SettingsTab } from './sections'

/** The same on the settings page and in the review. */
export const SECTION_ICONS: Record<SettingsTab, Component> = {
  general: Settings2,
  appearance: Palette,
  files: ListFilter,
  ai: McpMark,
  about: Info,
}
