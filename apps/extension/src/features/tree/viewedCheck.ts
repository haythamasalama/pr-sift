/**
 * The viewed box on a row of the tree. In a big review nearly every row has one ticked, so it stays small and pale and the
 * names keep the eye: the colour of the box on the file, thinned. The area that takes a click is larger than the box.
 */
export const VIEWED_CHECK =
  'size-3 rounded-[3px] after:-inset-x-1 after:-inset-y-1.5 hover:border-muted-foreground/60 ' +
  'data-checked:border-viewed/50 data-checked:bg-viewed/12 data-checked:text-viewed data-checked:hover:border-viewed ' +
  'dark:data-checked:border-viewed/50 dark:data-checked:bg-viewed/15 data-[state=indeterminate]:text-viewed ' +
  '[&_[data-slot=checkbox-indicator]>svg]:size-2.5 [&_[data-slot=checkbox-indicator]>svg]:stroke-[2.5]'
/** The same box on the file itself, where there is one: filled. */
export const VIEWED_FILLED = 'data-checked:border-viewed data-checked:bg-viewed dark:data-checked:bg-viewed'
/** Names already read step back a little, and stay easy to read. */
export const VIEWED_NAME = 'text-foreground/85'
