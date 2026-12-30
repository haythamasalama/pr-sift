// The shapes that the review, the code and the list share, so the three read as one in every theme.

/** A switch between a few choices: a grey track, and a white piece on the one that is on. `--edge` is a theme's line round both. */
export const TRACK = 'gap-0.5 rounded-lg bg-well p-[3px] inset-ring inset-ring-(--edge) data-[size=sm]:rounded-lg'
export const TRACK_ITEM =
  'h-[26px] min-w-0 rounded-md px-[11px] text-xs font-normal text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground aria-pressed:border-(--edge) aria-pressed:bg-raised aria-pressed:font-medium aria-pressed:text-foreground data-[state=on]:border-(--edge) data-[state=on]:bg-raised data-[state=on]:font-medium data-[state=on]:text-foreground [&_svg:not([class*=size-])]:size-3.5'
/** Something that filters when clicked. Its line is softer than the one round a button. */
export const CHIP = '[--outline:var(--chip)] h-6 gap-1.5 rounded-md px-2 text-[11px] font-normal shadow-none has-data-count:pr-1'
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
