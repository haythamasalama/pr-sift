// A note that is being written and one that is saved are the same card on the same ground, so saving moves nothing.

/** The strip between two lines of code. A comment thread from GitHub lies on the same one. */
export const NOTE_GROUND = 'border-y bg-muted/50 px-3 py-2.5 font-app'
export const NOTE_CARD = 'max-w-[760px] rounded-lg border bg-card text-card-foreground'
/** The code that a note was written about. */
export const NOTE_QUOTE = 'truncate rounded-md bg-muted px-2 py-1 text-[11px] leading-4 whitespace-pre'
/** An icon in the head of a note. */
export const NOTE_ACTION = 'text-muted-foreground hover:text-foreground [&_svg:not([class*=size-])]:size-3.5'
/**
 * Save with nothing to save yet looks like Merge when it can't merge: the theme's line round quiet words. It changes at once: in a big
 * pull request the page is busy at the first letter, and a fading ground turned black long before the words on it turned white.
 */
export const NOTE_SAVE =
  'transition-none disabled:border-(--edge) disabled:bg-background disabled:text-muted-foreground disabled:opacity-60 dark:disabled:bg-transparent'
