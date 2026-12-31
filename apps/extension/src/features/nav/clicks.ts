/** Runs `then` on a plain click. A click with a modifier keeps the browser's own meaning: a new tab, a new window. */
export function plainClick(event: MouseEvent, then: () => void) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  then()
}
