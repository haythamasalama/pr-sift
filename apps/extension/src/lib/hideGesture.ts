/**
 * Hiding a chip, a saved filter or a folder is a right-click, which works with a
 * mouse but not always on a Windows or Linux touchpad, where a two-finger tap can
 * be turned off. A click with Shift (or Alt, Ctrl, Cmd) does the same everywhere.
 * The keyboard menu key and Shift+F10 also fire `contextmenu` on the focused button.
 */
export const isHideGesture = (e: MouseEvent) => e.shiftKey || e.altKey || e.metaKey || e.ctrlKey

/** The first steps mark one folder to try it on. There a plain click is enough. */
export const isHideClick = (e: MouseEvent) => isHideGesture(e) || (e.currentTarget as HTMLElement).hasAttribute('data-guided')
