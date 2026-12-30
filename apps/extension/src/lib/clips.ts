const files = import.meta.glob<string>('../assets/clips/*.webm', { eager: true, query: '?url', import: 'default' })

/** Short films of the real review, one for light and one for dark. */
export type ClipId = 'open' | 'hide' | 'push' | 'note' | 'ai' | 'menu' | 'auto' | 'pull-list'
/** The flat color a clip stands on. */
export type ClipField = 'pink' | 'yellow' | 'purple' | 'coral' | 'blue' | 'sand'

export function clipUrl(id: ClipId, dark: boolean) {
  return files[`../assets/clips/${id}-${dark ? 'dark' : 'light'}.webm`]
}
