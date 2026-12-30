import { onMounted, watch, type ShallowRef } from 'vue'

/** Scrolls the tab on screen into the row of tabs, where there are more than fit. Only the row moves, never the page. */
export function useTabInView(row: Readonly<ShallowRef<HTMLElement | null>>, changed: () => unknown) {
  function show() {
    const tab = row.value?.querySelector('[data-on]')
    if (!row.value || !tab) return
    const outer = row.value.getBoundingClientRect()
    const inner = tab.getBoundingClientRect()
    // Room for the curves beside the tab.
    const room = 12
    if (inner.left - room < outer.left) row.value.scrollLeft -= outer.left - inner.left + room
    else if (inner.right + room > outer.right) row.value.scrollLeft += inner.right + room - outer.right
    if (inner.top - room < outer.top) row.value.scrollTop -= outer.top - inner.top + room
    else if (inner.bottom + room > outer.bottom) row.value.scrollTop += inner.bottom + room - outer.bottom
  }
  onMounted(show)
  watch(changed, show, { flush: 'post' })
}
