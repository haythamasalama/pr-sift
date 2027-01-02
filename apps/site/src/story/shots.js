// The two stories, press by press: what is new, and a whole review from the list to the merge. `length` is how far the page scrolls for each one, in heights of the screen. The pointer goes to
// `press` (a place on that screen, by its name in screens.json) and the next screen comes in when it gets there. With `carry`
// it holds what the last press took, and lets it go there.
const OPENING = 1.05
export const THEME_LENGTH = 0.17

const REVIEW = 'github.com/acme/storefront/pull/482/files'
const OTHER = 'github.com/acme/storefront/pull/476/files'
const LIST = 'github.com/acme/storefront/pulls'
const CART = 'github.com/acme/storefront/blob/main/app/Cart/Cart.php'
const GUEST = 'github.com/acme/storefront/blob/main/app/Cart/GuestCart.php'

const SHOTS = [
  { chapter: 'one', step: 0, screen: 'readme', press: 'go:list', length: 0.5 },
  { chapter: 'one', step: 1, screen: 'list', press: 'first', length: 0.44, address: LIST },
  { chapter: 'one', step: 2, screen: 'review', press: 'close', length: 0.5, address: REVIEW },
  { chapter: 'one', step: 1, screen: 'list', press: 'go:code', length: 0.2, address: LIST },
  { chapter: 'code', step: 0, screen: 'readme', press: 'file', length: 0.53 },
  { chapter: 'code', step: 1, screen: 'code', press: 'search', length: 0.31 },
  { chapter: 'code', step: 2, screen: 'code', type: ['input', 'coupon'], then: 'search', press: 'hit', length: 0.52 },
  { chapter: 'code', step: 3, screen: 'found', press: 'go:list', length: 0.38 },
  { chapter: 'tabs', step: 0, screen: 'list', press: 'first', length: 0.52, address: LIST },
  { chapter: 'tabs', step: 0, screen: 'review', press: 'go:list', length: 0.26, address: REVIEW },
  { chapter: 'tabs', step: 0, screen: 'list2', press: 'second', length: 0.22, address: LIST },
  { chapter: 'tabs', step: 0, screen: 'second', press: 'go:482', length: 0.26, address: OTHER },
  { chapter: 'tabs', step: 1, screen: 'back', press: 'plus', length: 0.26, address: REVIEW },
  {
    chapter: 'tabs',
    step: 1,
    screen: 'note',
    type: ['textarea', 'Does this follow the cart’s rounding?'],
    press: 'save',
    length: 0.52,
    address: REVIEW,
  },
  { chapter: 'tabs', step: 2, screen: 'noted', press: 'go:code', length: 0.28, address: REVIEW },
  { chapter: 'tabs', step: 2, screen: 'look', length: 0.2, address: CART },
  { chapter: 'side', step: 0, screen: 'look', press: 'guest', length: 0.4, address: CART },
  { chapter: 'side', step: 1, screen: 'files', press: 'lift', length: 0.3, address: GUEST },
  { chapter: 'side', step: 1, screen: 'lifted', press: 'half', carry: true, length: 0.42, address: GUEST },
  { chapter: 'side', step: 2, screen: 'pair', press: 'differ', length: 0.34, address: GUEST },
  { chapter: 'side', step: 2, screen: 'differs', press: 'go:482', length: 0.36, address: GUEST },
  { chapter: 'side', step: 3, screen: 'alone', press: 'go:476', length: 0.26, address: REVIEW },
  { chapter: 'side', step: 3, screen: 'lifted2', press: 'half', carry: true, length: 0.42, address: REVIEW },
  { chapter: 'side', step: 3, screen: 'reviews', press: 'shut', length: 0.4, address: OTHER },
  { chapter: 'place', step: 0, screen: 'waits', press: 'state', length: 0.48, address: OTHER },
  { chapter: 'place', step: 0, screen: 'states', press: 'go:482', length: 0.36, address: OTHER },
  { chapter: 'place', step: 1, screen: 'ready', press: 'approve', length: 0.26, address: REVIEW },
  { chapter: 'place', step: 1, screen: 'approved', press: 'pill', length: 0.24, address: REVIEW },
  { chapter: 'place', step: 1, screen: 'who', press: 'merge', length: 0.36, address: REVIEW },
  { chapter: 'place', step: 2, screen: 'merge', press: 'confirm', length: 0.36, address: REVIEW },
  { chapter: 'place', step: 2, screen: 'merged', press: 'looks', length: 0.36, address: REVIEW },
]
// Where a place has no name on the screen itself.
const PLACES = { close: [704, 24], state: [140, 101], merge: [1014, 70], looks: [1079, 24], 'go:476': [545, 24] }

// One pull request from the list to the merge. `look` is a place the pointer visits without pressing.
const REVIEW_SHOTS = [
  { chapter: 'list', step: 0, screen: 'pulls', press: 'tick1', length: 0.42, address: LIST },
  { chapter: 'list', step: 1, screen: 'tick1', press: 'tick2', length: 0.2, address: LIST },
  { chapter: 'list', step: 2, screen: 'tick2', press: 'approve', length: 0.24, address: LIST },
  { chapter: 'list', step: 2, screen: 'ask', press: 'ok', length: 0.24, address: LIST },
  { chapter: 'list', step: 2, screen: 'approvedAll', press: 'open', length: 0.32, address: LIST },
  { chapter: 'hide', step: 0, screen: 'noise0', press: 'folder', length: 0.36, address: REVIEW },
  { chapter: 'hide', step: 1, screen: 'noise1', press: 'folder', length: 0.15, address: REVIEW },
  { chapter: 'hide', step: 1, screen: 'noise2', press: 'folder', length: 0.15, address: REVIEW },
  { chapter: 'hide', step: 1, screen: 'noise3', press: 'folder', length: 0.17, address: REVIEW },
  { chapter: 'hide', step: 2, screen: 'left', press: 'notes', length: 0.34, address: REVIEW },
  { chapter: 'ai', step: 0, screen: 'withNotes', press: 'notes', length: 0.36, address: REVIEW },
  { chapter: 'ai', step: 1, screen: 'notes', press: 'copy', length: 0.32, address: REVIEW },
  { chapter: 'ai', step: 2, screen: 'copied', press: 'close', length: 0.3, address: REVIEW },
  { chapter: 'push', step: 0, screen: 'left', press: 'viewed', length: 0.26, address: REVIEW },
  { chapter: 'push', step: 0, screen: 'read4', press: 'viewed', length: 0.14, address: REVIEW },
  { chapter: 'push', step: 0, screen: 'read8', press: 'viewed', length: 0.14, address: REVIEW },
  { chapter: 'push', step: 0, screen: 'allRead', length: 0.14, address: REVIEW },
  { chapter: 'push', step: 1, screen: 'pushed', press: 'refresh', length: 0.34, address: REVIEW },
  { chapter: 'push', step: 2, screen: 'back3', press: 'viewed', length: 0.36, address: REVIEW },
  { chapter: 'merge', step: 0, screen: 'done', press: 'merge', length: 0.34, address: REVIEW },
  { chapter: 'merge', step: 1, screen: 'asks', press: 'fold', length: 0.3, address: REVIEW },
  { chapter: 'merge', step: 1, screen: 'authors', press: 'claude', look: true, length: 0.3, address: REVIEW },
  { chapter: 'merge', step: 2, screen: 'authors', press: 'confirm', length: 0.32, address: REVIEW },
  { chapter: 'merge', step: 2, screen: 'mergedAll', length: 0.3, address: REVIEW },
]
const REVIEW_PLACES = { notes: [1152, 70], close: [922, 105] }

export const STORIES = {
  new: { opening: OPENING, shots: SHOTS, places: PLACES },
  review: { opening: 0, shots: REVIEW_SHOTS, places: REVIEW_PLACES },
}
export const lengthOf = ({ opening, shots }) => opening + shots.reduce((sum, shot) => sum + shot.length, 0)
