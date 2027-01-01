import { useMediaQuery } from '@vueuse/core'
import { computed, inject, onMounted, shallowRef, watch, type InjectionKey, type Ref } from 'vue'
import { DEFAULTS, getSettings, saveSetting } from '../../lib/settings'
import { useResizable } from '../review/useResizable'

const LEAST = 220
const MOST = 760

/** The column with the files. One for every tab, so it keeps its width and stays hidden from one to the next. */
export function createPane() {
  const { width, dragging, start, set } = useResizable(DEFAULTS.sidebarWidth, LEAST, MOST, (px) => saveSetting('sidebarWidth', px))
  const hidden = shallowRef(DEFAULTS.sidebarCollapsed)
  /** No room beside the page, so it opens over it. */
  const compact: Readonly<Ref<boolean>> = useMediaQuery('(max-width: 900px)')
  const drawer: Ref<boolean> = shallowRef(false)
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

/**
 * The column for a page that can also be one of two. In a half there is no room for the files beside it, so each half opens its
 * own over itself. With the tabs on the side they stay in that column, for the half in use.
 */
export function halfPane(shared: Pane, half: () => boolean): Pane {
  const own = shallowRef(false)
  const alone = computed(() => half() && !shared.host.value)
  watch(alone, () => (own.value = false))
  return {
    ...shared,
    compact: computed(() => alone.value || shared.compact.value),
    drawer: computed({
      get: () => (alone.value ? own.value : shared.drawer.value),
      set: (on) => void (alone.value ? (own.value = on) : (shared.drawer.value = on)),
    }),
    shown: computed(() => (alone.value ? own.value : shared.shown.value)),
    beside: computed(() => !alone.value && shared.beside.value),
    show: (on) => (alone.value ? void (own.value = on) : shared.show(on)),
    toggle: () => (alone.value ? void (own.value = !own.value) : shared.toggle()),
    done: () => (alone.value ? void (own.value = false) : shared.done()),
  }
}

export type Pane = ReturnType<typeof createPane>

export const paneKey: InjectionKey<Pane> = Symbol('pane')

/** The shell's column, or one of its own for a panel that stands alone. */
export const usePane = (): Pane => inject(paneKey, null) ?? createPane()
