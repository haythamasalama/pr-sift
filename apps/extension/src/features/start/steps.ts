import type { SettingsSectionId } from '../settings/sections'
import type { StepId } from './startState'

export interface Step {
  id: StepId
  label: string
  /** The settings that do this step. */
  settings?: SettingsSectionId
  /** What to press in the review, marked there with `data-guide`, and how. */
  guide?: { target: string; text: string }
}

export const STEPS: readonly Step[] = [
  { id: 'open', label: 'Open a pull request' },
  { id: 'filter', label: 'Filter the files', guide: { target: 'type', text: 'Click a type to see only its files. Shift-click hides it.' } },
  { id: 'folder', label: 'Hide a folder', guide: { target: 'folder', text: 'Shift-click a folder and its files leave the review.' } },
  { id: 'github', label: 'Connect GitHub', settings: 'token' },
  { id: 'colors', label: 'Pick your colors', settings: 'appearance' },
  { id: 'note', label: 'Leave a private note', guide: { target: 'note', text: 'Press + beside a line. Only you see the note.' } },
  { id: 'ai', label: 'Talk to your AI', settings: 'ai' },
]
