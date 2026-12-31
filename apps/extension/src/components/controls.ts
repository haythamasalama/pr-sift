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
/** The box over a list of files, pull requests or code. */
export const SEARCH =
  'h-9 rounded-lg border-(--edge) bg-field pl-[35px] text-[13px] shadow-none focus-visible:border-foreground/30 focus-visible:ring-0 md:text-[13px] dark:bg-field'
/** One line in the column beside a page. */
export const ROW = 'flex h-[30px] w-full items-center rounded-md text-left hover:bg-accent'
/** The line at the top of a page. It leaves room for the buttons that lie over its corners while a column is away. */
export const PAGE_HEAD = 'flex h-[52px] items-center pl-(--page-start,20px) pr-[calc(14px+var(--shell-end,0px))]'
