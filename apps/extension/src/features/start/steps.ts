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
  /** Said instead when this pull request has nothing to try it on. The step then counts as done, so nobody waits at it. */
  none: string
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
    hint: 'Click it to see only its files. Shift-click hides them.',
    none: 'This pull request has no file types to choose from.',
  },
  {
    id: 'folder',
    icon: FolderMinus,
    label: 'Hide a folder',
    text: 'Leave the noise out for good.',
    hint: 'Click it and its files leave the review. Later, Shift-click hides any folder.',
    none: 'There is no folder to hide here. In the next one, Shift-click it.',
  },
  {
    id: 'note',
    icon: NotebookPen,
    label: 'Leave a private note',
    text: 'Only you see it.',
    hint: 'Press + beside this line, write, and save.',
    none: 'There is no line to write on here. In the next one, press + beside it.',
  },
  { id: 'ai', icon: McpMark, label: 'Ask your AI', text: 'Claude, Codex, Cursor or Copilot.', settings: 'ai' },
  { id: 'look', icon: Palette, label: 'Pick your look', text: 'Themes, colors and sizes.', settings: 'appearance' },
]
