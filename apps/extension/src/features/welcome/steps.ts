import type { Act } from '../story/play'

export interface Step {
  id: 'open' | 'code' | 'hide' | 'push' | 'note' | 'ai' | 'looks'
  name: string
  /** The color the page takes. The themes bring their own. */
  field?: 'pink' | 'yellow' | 'blue' | 'purple' | 'coral'
  /** When each line lights up, in seconds of its clip. */
  lines: readonly { at: number; text: string }[]
  /** The number that sums the clip up, on the corner of its window. The film has it too, cut by the window's edge. */
  counts?: readonly { at: number; to?: number; n: number; text: string }[]
}

/** How long the pointer takes for one act of the code step. */
export const ACT_SECONDS = 3.4

const CART = 'github.com/acme/storefront/blob/main/app/Cart/Cart.php'
/** The code step plays on real screens, since that is the part that must be seen from close. */
export const CODE_ACTS: readonly Act[] = [
  { scene: 'readme', spot: 'file' },
  { scene: 'code', spot: 'search', type: { into: 'search', text: 'coupon' }, address: CART },
  { scene: 'search', spot: 'hit', address: CART },
  { scene: 'found', address: CART },
]

// One thing to learn on each, said in three short lines that move with the clip.
export const STEPS: readonly Step[] = [
  {
    id: 'open',
    name: 'Open it',
    field: 'pink',
    lines: [
      { at: 0, text: 'Open a pull request on GitHub.' },
      { at: 2.3, text: 'Press PR Sift, bottom right.' },
      { at: 3.5, text: 'Read, filter and approve there.' },
    ],
  },
  {
    id: 'code',
    name: 'Read the code',
    field: 'yellow',
    lines: [
      { at: 0, text: 'Press PR Sift on a repository.' },
      { at: ACT_SECONDS, text: 'Look for a word in the code.' },
      { at: ACT_SECONDS * 2, text: 'Land on its line.' },
    ],
  },
  {
    id: 'hide',
    name: 'Hide the noise',
    field: 'blue',
    lines: [
      { at: 0, text: '208 files, and most are noise.' },
      { at: 1, text: 'Shift-click a folder to hide it.' },
      { at: 5.4, text: '10 files left. Start here.' },
    ],
    counts: [
      { at: 0.1, to: 2, n: 208, text: 'files' },
      { at: 5.2, n: 10, text: 'files left' },
    ],
  },
  {
    id: 'push',
    name: 'See what changed',
    field: 'purple',
    lines: [
      { at: 0, text: 'You read every file.' },
      { at: 1.6, text: 'Then a new push lands.' },
      { at: 4.1, text: 'Read only the 3 that changed.' },
    ],
    counts: [{ at: 4.2, n: 3, text: 'files changed' }],
  },
  {
    id: 'note',
    name: 'Leave a note',
    field: 'coral',
    lines: [
      { at: 0, text: 'A question about some lines?' },
      { at: 2, text: 'Drag over them and write it.' },
      { at: 6.8, text: 'Only you see it, until you post it.' },
    ],
  },
  {
    id: 'ai',
    name: 'Ask your AI',
    field: 'yellow',
    lines: [
      { at: 0, text: 'Ask the AI you already use.' },
      { at: 2.4, text: 'It marks the easy files for you.' },
      { at: 4.6, text: '10 files left to read.' },
    ],
    counts: [{ at: 4.7, n: 10, text: 'files left' }],
  },
  // The last one has no film: it is the themes themselves.
  { id: 'looks', name: 'Make it yours', lines: [] },
]

/** The line being said at that second of the clip. */
export const lineAt = (step: Step, seconds: number) => Math.max(0, step.lines.filter(({ at }) => seconds >= at - 0.1).length - 1)
