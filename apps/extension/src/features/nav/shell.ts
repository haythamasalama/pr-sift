import { useMediaQuery } from '@vueuse/core'
import { computed, inject, watch, type InjectionKey, type Ref, type ShallowRef } from 'vue'
import type { CodeSpot } from './views'
import type { PrFile } from '../../lib/types'

export interface ShellContext {
  /** Pixels of the window beside a panel, which the panel can't use. */
  inset: Ref<number>
  /** The files of the tab on screen, for the settings that count them. */
  files: ShallowRef<PrFile[] | undefined>
  openCode: (spot: CodeSpot) => void
}

export const shellKey: InjectionKey<ShellContext> = Symbol('shell')

/** Whether a panel is at most this wide. */
export function usePanelMax(width: number): Ref<boolean> {
  const shell = inject(shellKey, null)
  return useMediaQuery(computed(() => `(max-width: ${width + (shell?.inset.value ?? 0)}px)`))
}

/** Tells the settings which files are on screen, while this panel is. */
export function usePanelFiles(active: () => boolean, files: Ref<PrFile[]>) {
  const shell = inject(shellKey, null)
  if (shell) watch([active, files], () => active() && (shell.files.value = files.value), { immediate: true })
}

/** Opens a file in the Code tab, where there is one. */
export const useOpenCode = () => inject(shellKey, null)?.openCode
