import type { Component } from 'vue'
import { FolderMinus, ListFilter, NotebookPen, Palette } from '@lucide/vue'
import McpMark from '../../components/McpMark.vue'
import type { SettingsSectionId } from '../settings/sections'
import type { StepId } from './startState'

interface Step {
  id: StepId
  icon: Component
  label: string
  text: string
}
/** Done in the review itself: `hint` shows beside the thing to press, which is marked there with `data-guide`. */
interface GuidedStep extends Step {
  hint: string
}
/** Done in the settings, which open beside the review. */
interface SettingsStep extends Step {
  settings: SettingsSectionId
}

// The five things worth knowing first. Each is one press away from being tried on the pull request that is open.
export const STEPS: readonly (GuidedStep | SettingsStep)[] = [
  {
    id: 'type',
    icon: ListFilter,
    label: 'Show one file type',
    text: 'The rest step aside.',
    hint: 'Click a type to see only its files. Shift-click hides it.',
  },
  {
    id: 'folder',
    icon: FolderMinus,
    label: 'Hide a folder',
    text: 'Leave the noise out for good.',
    hint: 'Shift-click a folder and its files leave the review.',
  },
  {
    id: 'note',
    icon: NotebookPen,
    label: 'Leave a private note',
    text: 'Only you see it.',
    hint: 'Press + beside a line, and write.',
  },
  { id: 'ai', icon: McpMark, label: 'Ask your AI', text: 'Claude, Codex, Cursor or Copilot.', settings: 'ai' },
  { id: 'look', icon: Palette, label: 'Pick your look', text: 'Themes, colors and sizes.', settings: 'appearance' },
]
