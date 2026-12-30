import type { ClipField, ClipId } from '../../lib/clips'

export interface Step {
  id: Exclude<ClipId, 'menu' | 'auto' | 'pull-list'> | 'looks'
  name: string
  field: ClipField
  /** When each line lights up, in seconds of its clip. */
  lines: readonly { at: number; text: string }[]
}

// One thing to learn on each, said in three short lines that move with the clip.
export const STEPS: readonly Step[] = [
  {
    id: 'open',
    name: 'Open it',
    field: 'pink',
    lines: [
      { at: 0, text: 'Open a pull request on GitHub.' },
      { at: 2.6, text: 'Press PR Sift, bottom right.' },
      { at: 6, text: 'Or press its icon in your toolbar.' },
    ],
  },
  {
    id: 'hide',
    name: 'Hide the noise',
    field: 'yellow',
    lines: [
      { at: 0, text: '212 files, and most are noise.' },
      { at: 1.7, text: 'Shift-click a folder to hide it.' },
      { at: 5.8, text: '13 files left. Start here.' },
    ],
  },
  {
    id: 'push',
    name: 'See what changed',
    field: 'purple',
    lines: [
      { at: 0, text: 'You read every file.' },
      { at: 2, text: 'Then a new push lands.' },
      { at: 5.2, text: 'Read only the 3 that changed.' },
    ],
  },
  {
    id: 'note',
    name: 'Leave a note',
    field: 'coral',
    lines: [
      { at: 0, text: 'A question about some lines?' },
      { at: 1.7, text: 'Drag over them and write it.' },
      { at: 6, text: 'Only you see it, until you post it.' },
    ],
  },
  {
    id: 'ai',
    name: 'Ask your AI',
    field: 'blue',
    lines: [
      { at: 0, text: 'Ask the AI you already use.' },
      { at: 4.3, text: 'It marks the easy files for you.' },
      { at: 5.6, text: '12 files left to read.' },
    ],
  },
  {
    id: 'looks',
    name: 'Make it yours',
    field: 'sand',
    lines: [
      { at: 0, text: 'Press the look you like.' },
      { at: 1, text: 'It’s saved right away.' },
    ],
  },
]

/** The line being said at that second of the clip. */
export const lineAt = (step: Step, seconds: number) => Math.max(0, step.lines.filter(({ at }) => seconds >= at - 0.1).length - 1)
