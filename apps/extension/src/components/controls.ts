// The shapes that the review, the code and the list share, so the three read as one in every theme.

/** A switch between a few choices: a grey track inside the theme's line, `--edge`. The ground alone tells the one that is on. */
export const TRACK = 'gap-0.5 rounded-lg bg-(--track) p-[3px] inset-ring inset-ring-(--edge) data-[size=sm]:rounded-lg'
export const TRACK_ITEM =
  'h-[26px] min-w-0 rounded-md px-[11px] text-xs font-normal text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground aria-pressed:border-transparent aria-pressed:bg-raised aria-pressed:font-medium aria-pressed:text-foreground data-[state=on]:border-transparent data-[state=on]:bg-raised data-[state=on]:font-medium data-[state=on]:text-foreground [&_svg:not([class*=size-])]:size-3.5'
/**
 * Something that filters when clicked. Its line is softer than the one round a button. `--hue` is its own colour, the theme's unless it
 * has one: it colours the line, the name and the count of a chip that is on, and the ground stays the page's.
 */
export const CHIP =
  '[--hue:var(--link,var(--primary))] [--outline:var(--chip)] h-6 gap-1.5 rounded-md px-2 text-[11px] font-normal shadow-none has-data-count:pr-1'
export const CHIP_ON =
  'border-(--hue)/55 bg-background text-(--hue) font-medium hover:border-(--hue) hover:bg-background hover:text-(--hue) dark:bg-transparent'
/** What a filter always hides: crossed out in the colour of what is taken away, so it never looks switched off. */
export const CHIP_HIDDEN = '[--hue:var(--destructive)] border-(--hue)/40 text-(--hue) hover:border-(--hue) hover:text-(--hue)'
/** A quiet button in a bar of filters. */
export const TOOL =
  'h-7 gap-1.5 rounded-md px-[9px] text-xs font-normal text-muted-foreground shadow-none hover:text-foreground [&_svg:not([class*=size-])]:size-3.5'
export const TOOL_ICON = 'size-7 rounded-md text-muted-foreground hover:text-foreground [&_svg:not([class*=size-])]:size-3.5'
/** An icon button in the header of a file. */
export const HEAD_ICON = 'size-[30px] text-muted-foreground [&_svg:not([class*=size-])]:size-[15px]'
/** The box over a list of files, pull requests or code. */
export const SEARCH =
  'h-9 rounded-lg border-(--edge) bg-field pl-[35px] text-[13px] shadow-none focus-visible:border-foreground/30 focus-visible:ring-0 md:text-[13px] dark:bg-field'
/** Around code where something was found: each match, and the one that is walked to. */
export const MARKED =
  '[&_mark]:rounded-[min(var(--radius),2px)] [&_mark]:bg-attention/30 [&_mark]:text-inherit [&_mark[data-now]]:bg-attention/42 [&_mark[data-now]]:shadow-[0_0_0_1.5px_var(--attention)]'
/** One line in the column beside a page. */
export const ROW = 'flex h-[30px] w-full items-center rounded-md text-left hover:bg-accent'
/** The line at the top of a page. It leaves room for the buttons that lie over its corners while a column is away. */
export const PAGE_HEAD = 'flex h-[52px] items-center pl-(--page-start,20px) pr-[calc(14px+var(--shell-end,0px))]'
/**
 * A file on a page of files. Its header stays at the top while the code moves under it and keeps its round corners there, so the line
 * round the card is drawn in parts: the header has its own, the card has the sides and the foot. With `data-closed` it is only a header.
 */
export const CARD =
  'group/card relative isolate overflow-clip rounded-xl bg-background px-px pb-px before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:bottom-(--radius-xl) before:border-x before:border-(--line,var(--border)) after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-10 after:h-(--radius-xl) after:rounded-b-xl after:border after:border-t-0 after:border-(--line,var(--border)) data-closed:pb-0 data-closed:before:hidden data-closed:after:hidden'
/** Holds the header in place. Its ground is the page's, which is what shows outside the round corners. */
export const CARD_TOP = 'sticky z-10 -mx-px bg-background'
export const CARD_HEAD =
  'flex min-h-[43px] items-center rounded-t-xl border border-b-0 border-(--line,var(--border)) bg-muted bg-clip-padding px-2 pt-1 pb-[5px] inset-shadow-[0_-1px_var(--edge)] group-data-closed/card:min-h-11 group-data-closed/card:rounded-xl group-data-closed/card:border-b group-data-closed/card:pb-1 group-data-closed/card:inset-shadow-none'
export const CARD_BODY = 'overflow-clip rounded-b-[calc(var(--radius-xl)-1px)]'
