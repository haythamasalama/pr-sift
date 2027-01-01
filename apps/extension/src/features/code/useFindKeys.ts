import { onBeforeUnmount, onMounted, type Ref } from 'vue'

const isFindKey = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === 'KeyF'
const isInside = (e: Event, selector: string) => e.composedPath().some((el) => el instanceof Element && el.matches(selector))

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
  // A key pressed inside PR Sift can only be kept from the browser there (lib/isolate.ts), and one on GitHub's page only outside.
  let scope: Node | undefined
  const onKeyInside = (e: Event) => onKey(e as KeyboardEvent)
  const onKeyOutside = (e: KeyboardEvent) => scope && !e.composedPath().includes(scope) && onKey(e)
  onMounted(() => {
    scope = panel.value!.getRootNode()
    scope.addEventListener('keydown', onKeyInside, true)
    window.addEventListener('keydown', onKeyOutside, true)
  })
  onBeforeUnmount(() => {
    scope?.removeEventListener('keydown', onKeyInside, true)
    window.removeEventListener('keydown', onKeyOutside, true)
  })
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
