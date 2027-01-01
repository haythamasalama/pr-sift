import type { Act } from '../story/play'

/** A step of the story: a few words, and what the pointer does while they stand there. */
export interface Beat {
  say: string
  more: string
  acts: readonly Act[]
}
export interface Chapter {
  id: string
  name: string
  field: 'yellow' | 'blue' | 'purple' | 'coral'
  /** What the newest version brought. Its name gets the dot. */
  fresh?: true
  beats: readonly Beat[]
}

const PULL = 'github.com/acme/storefront/pull'
const CART = 'github.com/acme/storefront/blob/main/app/Cart/Cart.php'
const GUEST = 'github.com/acme/storefront/blob/main/app/Cart/GuestCart.php'

// One sitting with PR Sift, from the code to a merge, and the tab of the browser never changes.
export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'code',
    name: 'Code',
    field: 'yellow',
    beats: [
      {
        say: 'Your code, right in the browser.',
        more: 'Press PR Sift on any repository.',
        acts: [{ scene: 'readme', spot: 'file' }],
      },
      {
        say: 'Look for a word.',
        more: 'One box finds a file by its name, and a word inside it.',
        acts: [{ scene: 'code', spot: 'search', type: { into: 'search', text: 'coupon' }, address: CART }],
      },
      {
        say: 'Land on its line.',
        more: 'Every place it is written in, a press away.',
        acts: [{ scene: 'search', spot: 'hit', address: CART }],
      },
    ],
  },
  {
    id: 'tabs',
    name: 'Tabs',
    field: 'blue',
    beats: [
      {
        say: 'Someone needs your review.',
        more: 'The pull requests are beside the code.',
        acts: [
          { scene: 'found', spot: 'list', address: CART },
          { scene: 'list', spot: 'first', address: 'github.com/acme/storefront/pulls' },
        ],
      },
      {
        say: 'Open one. Then another.',
        more: 'Each gets its own tab, and shows how much of it you have viewed.',
        acts: [
          { scene: 'review', spot: 'list', address: `${PULL}/482/files` },
          { scene: 'list2', spot: 'second', address: 'github.com/acme/storefront/pulls' },
          { scene: 'second', spot: '482', address: `${PULL}/476/files` },
        ],
      },
      {
        say: 'Not sure about a line? Write it down.',
        more: 'Only you see a note, until you post it.',
        acts: [
          { scene: 'both', spot: 'plus', address: `${PULL}/482/files` },
          {
            scene: 'note',
            spot: 'save',
            type: { into: 'textarea', text: 'Does this follow the cart’s rounding?' },
            address: `${PULL}/482/files`,
          },
        ],
      },
      {
        say: 'Go back to the code.',
        more: 'Every tab is right where you left it.',
        acts: [{ scene: 'noted', spot: 'code', address: `${PULL}/482/files` }],
      },
    ],
  },
  {
    id: 'side-by-side',
    name: 'Side by side',
    field: 'purple',
    fresh: true,
    beats: [
      {
        say: 'Files are tabs now, too.',
        more: 'Open another, and the first one stays.',
        acts: [{ scene: 'look', spot: 'guest', address: CART }],
      },
      {
        say: 'Drag one to the side.',
        more: 'Left or right. Two files share the page.',
        acts: [
          { scene: 'files', spot: 'lift', address: GUEST },
          { scene: 'lifted', spot: 'half', carry: true, address: GUEST },
        ],
      },
      {
        say: 'See what differs.',
        more: 'Equal lines stay level, and both files scroll together.',
        acts: [
          { scene: 'pair', spot: 'differ', address: GUEST },
          { scene: 'differs', address: GUEST },
        ],
      },
      {
        say: 'Reviews do it too.',
        more: 'Drag a review next to another. Each keeps its own files, Approve and Merge.',
        acts: [
          { scene: 'differs', spot: '482', address: GUEST },
          { scene: 'alone', spot: '476', address: `${PULL}/482/files` },
          { scene: 'lifted2', spot: 'half', carry: true, address: `${PULL}/482/files` },
          { scene: 'reviews', address: `${PULL}/476/files` },
        ],
      },
    ],
  },
  {
    id: 'one-place',
    name: 'One place',
    field: 'coral',
    beats: [
      {
        say: 'What is it waiting for?',
        more: 'Press its state. It says what stands in the way, and what settles it.',
        acts: [
          { scene: 'reviews', spot: 'shut', address: `${PULL}/476/files` },
          { scene: 'waits', spot: 'state', address: `${PULL}/476/files` },
        ],
      },
      {
        say: 'Approve it.',
        more: 'Or ask for changes, without leaving the review.',
        acts: [
          { scene: 'states', spot: '482', address: `${PULL}/476/files` },
          { scene: 'ready', spot: 'approve', address: `${PULL}/482/files` },
        ],
      },
      {
        say: 'See who else did.',
        more: 'Names and times, in the same button. Closing it is there too.',
        acts: [{ scene: 'approved', spot: 'pill', address: `${PULL}/482/files` }],
      },
      {
        say: 'Merge it.',
        more: 'Squash, merge or rebase, with the message ready.',
        acts: [
          { scene: 'who', spot: 'merge', address: `${PULL}/482/files` },
          { scene: 'merge', spot: 'confirm', address: `${PULL}/482/files` },
        ],
      },
      {
        say: 'And you never left.',
        more: 'One tab of your browser, from the code to the merge.',
        acts: [{ scene: 'merged', address: `${PULL}/482/files` }],
      },
    ],
  },
]
