import type { Ref } from 'vue'
import { isInside, usePanelKeys } from './usePanelKeys'

const isFindKey = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === 'KeyF'

/** Cmd/Ctrl+F opens PR Sift's own find, and Escape puts it away. */
export function useFindKeys(
  panel: Readonly<Ref<HTMLElement | null>>,
  { canFind, isOpen, open, close }: { canFind: () => boolean; isOpen: () => boolean; open: () => void; close: () => void },
) {
  function onKey(e: KeyboardEvent) {
    if (isFindKey(e)) {
      // Pressed again in its own box, it is the browser's.
      if (!canFind() || isInside(e, '[data-find], [role="dialog"]')) return
      e.preventDefault()
      open()
    } else if (e.key === 'Escape' && isOpen() && !isInside(e, 'input, textarea, [role="dialog"], [role="menu"]')) {
      e.stopPropagation()
      close()
    }
  }
  usePanelKeys(panel, onKey)
}

/** The arrow keys walk from the search box through its results and back. */
export function walkResults(event: KeyboardEvent, column: HTMLElement | null | undefined) {
  const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
  const rows = [...(column?.querySelectorAll<HTMLElement>('[data-search], [data-results] button') ?? [])]
  const at = rows.indexOf(event.target as HTMLElement)
  if (!by || at < 0 || rows.length < 2) return
  event.preventDefault()
  rows[Math.max(0, Math.min(rows.length - 1, at + by))]!.focus()
}
