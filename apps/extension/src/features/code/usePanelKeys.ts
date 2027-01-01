import { onBeforeUnmount, onMounted, type Ref } from 'vue'

export const isInside = (e: Event, selector: string) => e.composedPath().some((el) => el instanceof Element && el.matches(selector))

/** Hears every key pressed on the page before anyone else does. */
export function usePanelKeys(panel: Readonly<Ref<HTMLElement | null>>, onKey: (event: KeyboardEvent) => void) {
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
