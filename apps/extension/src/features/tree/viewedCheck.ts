/**
 * The viewed box on a row of the tree. It has the colour of the box on the file, so the two read as one thing, only lighter:
 * in a big review nearly every row has one ticked, and the names keep the eye. The area that takes a click is larger than
 * the box.
 */
export const VIEWED_CHECK =
  'size-3 rounded-[min(var(--radius),3px)] text-muted-foreground after:-inset-x-1 after:-inset-y-1.5 hover:border-muted-foreground/60 ' +
  'data-checked:border-transparent data-checked:bg-primary/80 data-checked:hover:border-transparent data-checked:hover:bg-primary ' +
  'dark:data-checked:bg-primary/80 dark:data-checked:hover:bg-primary ' +
  '[&_[data-slot=checkbox-indicator]>svg]:size-2.5 [&_[data-slot=checkbox-indicator]>svg]:stroke-[2.75]'
/** Names already read step back a little, and stay easy to read. */
export const VIEWED_NAME = 'text-foreground/85'
