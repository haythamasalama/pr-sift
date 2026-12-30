import { shallowRef } from 'vue'
import { loadPart } from '../../lib/injected'
import type { FileIcons } from '../../lib/types'

export interface Drawing {
  body: string
  /** The width and height of the square it is drawn on. */
  size: number
}

export interface IconSets {
  drawingOf(path: string, folder: boolean, set: Exclude<FileIcons, 'plain'>): Drawing
}

const sets = shallowRef<IconSets | null>(null)
let loading: Promise<void> | null = null

/** The icon sets, once they are here. The first call starts loading them. */
export function useIcons() {
  loading ??= (import.meta.env.MODE === 'test' ? import('./iconSets') : loadPart<IconSets>('icons')).then(
    (loaded) => void (sets.value = loaded),
    () => void (loading = null),
  )
  return sets
}
