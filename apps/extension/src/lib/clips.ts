const stills = import.meta.glob<string>('../assets/stills/*.webp', { eager: true, query: '?url', import: 'default' })

/** Short films of the real review, one for light and one for dark. */
export type ClipId = 'open' | 'hide' | 'push' | 'note' | 'ai' | 'auto' | 'pull-list'
/** The flat color a clip stands on. */
export type ClipField = 'pink' | 'yellow' | 'purple' | 'coral' | 'blue' | 'sand'

// The films are in media/clips of this repository and play from there, so the extension stays small. A commit and not a
// branch: an older version keeps the films that match it, whatever is changed later.
const CLIPS_AT = 'e0c5b393bac00a6be6578ae6fcc1915dea7dac2b'

const name = (id: ClipId, dark: boolean) => `${id}-${dark ? 'dark' : 'light'}`

export const clipUrl = (id: ClipId, dark: boolean) =>
  `https://raw.githubusercontent.com/haythamasalama/pr-sift/${CLIPS_AT}/media/clips/${name(id, dark)}.webm`

/** One picture of the film, bundled, for when GitHub can't be reached. */
export const stillUrl = (id: ClipId, dark: boolean) => stills[`../assets/stills/${name(id, dark)}.webp`]
