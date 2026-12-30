/**
 * The viewed box on a row of the tree. In a big review nearly every row has one ticked, so it stays small and grey and the
 * names keep the eye. The area that takes a click is larger than the box.
 */
export const VIEWED_CHECK =
  'size-3 rounded-[3px] text-muted-foreground after:-inset-x-1 after:-inset-y-1.5 hover:border-muted-foreground/60 ' +
  'data-checked:border-transparent data-checked:bg-muted-foreground/15 data-checked:text-muted-foreground ' +
  'data-checked:hover:border-muted-foreground/60 dark:data-checked:bg-muted-foreground/20 ' +
  '[&_[data-slot=checkbox-indicator]>svg]:size-2.5 [&_[data-slot=checkbox-indicator]>svg]:stroke-[2.5]'
/** Names already read step back a little, and stay easy to read. */
export const VIEWED_NAME = 'text-foreground/85'
