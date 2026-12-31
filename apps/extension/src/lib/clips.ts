const stills = import.meta.glob<string>('../assets/stills/*.webp', { eager: true, query: '?url', import: 'default' })

/** Short films of the real review, one for light and one for dark. */
export type ClipId = 'open' | 'hide' | 'push' | 'note' | 'ai' | 'filter' | 'pull-list' | 'tabs' | 'code' | 'looks' | 'states'

/** These show a whole wide window, so they take the width of the page. */
export const WIDE_CLIPS: ReadonlySet<ClipId> = new Set(['tabs', 'code', 'looks', 'states'])

/** The flat color each film stands on. It is in the film too, so the two must match. */
export const CLIP_FIELD: Record<ClipId, 'pink' | 'yellow' | 'purple' | 'coral' | 'blue' | 'sand'> = {
  open: 'pink',
  hide: 'yellow',
  push: 'purple',
  note: 'coral',
  ai: 'blue',
  filter: 'yellow',
  'pull-list': 'purple',
  tabs: 'blue',
  code: 'yellow',
  looks: 'purple',
  states: 'pink',
}

// The films are in media/clips of this repository and play from there, so the extension stays small. A commit and not a
// branch: an older version keeps the films that match it, whatever is changed later.
const CLIPS_AT = 'c98908445e0ccabbc412c1b4a5aed5fafc9c5af0'

const name = (id: ClipId, dark: boolean) => `${id}-${dark ? 'dark' : 'light'}`

export const clipUrl = (id: ClipId, dark: boolean) =>
  `https://raw.githubusercontent.com/haythamasalama/pr-sift/${CLIPS_AT}/media/clips/${name(id, dark)}.webm`

/** One picture of the film, bundled, for when GitHub can't be reached. */
export const stillUrl = (id: ClipId, dark: boolean) => stills[`../assets/stills/${name(id, dark)}.webp`]
