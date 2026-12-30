import { useMediaQuery } from '@vueuse/core'
import { computed, inject, onMounted, shallowRef, type InjectionKey } from 'vue'
import { DEFAULTS, getSettings, saveSetting } from '../../lib/settings'
import { useResizable } from '../review/useResizable'

const LEAST = 220
const MOST = 760

/** The column with the files. One for every tab, so it keeps its width and stays hidden from one to the next. */
export function createPane() {
  const { width, dragging, start, set } = useResizable(DEFAULTS.sidebarWidth, LEAST, MOST, (px) => saveSetting('sidebarWidth', px))
  const hidden = shallowRef(DEFAULTS.sidebarCollapsed)
  /** No room beside the page, so it opens over it. */
  const compact = useMediaQuery('(max-width: 900px)')
  const drawer = shallowRef(false)
  const shown = computed(() => (compact.value ? drawer.value : !hidden.value))
  /** Stands beside the page. Otherwise the button that brings it back lies over the page's first corner. */
  const beside = computed(() => !compact.value && !hidden.value)
  /** Where the tabs are on the side, the place in their column that takes the files. */
  const host = shallowRef<HTMLElement | null>(null)

  function show(on: boolean) {
    if (compact.value) return void (drawer.value = on)
    hidden.value = !on
    void saveSetting('sidebarCollapsed', !on)
  }

  onMounted(async () => {
    const settings = await getSettings()
    set(settings.sidebarWidth)
    hidden.value = settings.sidebarCollapsed
  })

  return {
    width,
    dragging,
    start,
    hidden,
    compact,
    drawer,
    shown,
    beside,
    host,
    show,
    toggle: () => show(!shown.value),
    /** After a choice in the drawer, which covers what was chosen. */
    done: () => void (drawer.value = false),
    reset() {
      set(DEFAULTS.sidebarWidth)
      void saveSetting('sidebarWidth', DEFAULTS.sidebarWidth)
    },
  }
}

export type Pane = ReturnType<typeof createPane>

export const paneKey: InjectionKey<Pane> = Symbol('pane')

/** The shell's column, or one of its own for a panel that stands alone. */
export const usePane = (): Pane => inject(paneKey, null) ?? createPane()
