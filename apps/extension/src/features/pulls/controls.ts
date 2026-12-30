// A button at the end of the list's own line. The switches and chips are shared with the review, in components/controls.
export const TOOL =
  'h-8 gap-2 rounded-lg px-2.5 text-[13px] font-normal text-muted-foreground shadow-none hover:text-foreground [&_svg:not([class*=size-])]:size-[15px]'
export const TOOL_ICON = 'size-8 rounded-lg text-muted-foreground hover:text-foreground [&_svg:not([class*=size-])]:size-[15px]'
// An empty box has to be seen on a plain row and on a ticked one, where the usual input border fades.
export const TICK = 'border-muted-foreground/60'
// Text that filters the list when clicked has a dotted line under it, as on GitHub. A pill already has a shape, so it
// only answers the pointer.
export const CLICKABLE = 'underline decoration-dotted decoration-current/60 decoration-1 underline-offset-[3px] hover:decoration-solid'
export const PILL = 'transition-colors hover:border-current/70'
export const COUNT = 'h-4 min-w-4 rounded-sm px-1 text-[11px] leading-none tabular-nums'
