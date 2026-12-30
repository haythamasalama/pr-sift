// The same shapes as the review's filter bar, so the two screens read as one in every theme.
export const TOOL = 'h-[26px] gap-[5px] rounded-sm px-2 text-xs font-normal shadow-none [&_svg]:size-[13px]'
export const TOOL_ICON = 'size-[26px] rounded-sm text-muted-foreground hover:text-foreground [&_svg]:size-[13px]'
export const TRACK = 'gap-0.5 rounded-md bg-muted p-0.5'
export const TRACK_ITEM =
  'h-[22px] min-w-0 rounded-sm px-2 text-xs data-[state=on]:bg-background data-[state=on]:shadow-xs dark:data-[state=on]:bg-accent [&_svg]:size-[13px]'
// An empty box has to be seen on a plain row and on a ticked one, where the usual input border fades.
export const TICK = 'border-muted-foreground/60'
// Text that filters the list when clicked has a dotted line under it, as on GitHub. A pill already has a shape, so it
// only answers the pointer.
export const CLICKABLE = 'underline decoration-dotted decoration-current/60 decoration-1 underline-offset-[3px] hover:decoration-solid'
export const PILL = 'transition-colors hover:border-current/70'
export const COUNT = 'h-4 min-w-4 rounded-sm px-1 text-[11px] leading-none tabular-nums'
