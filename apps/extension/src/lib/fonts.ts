import inter from '../assets/fonts/inter-latin-wght-normal.woff2?inline'
import sansMedium from '../assets/fonts/ibm-plex-sans-latin-500-normal.woff2?inline'
import sans from '../assets/fonts/ibm-plex-sans-latin-400-normal.woff2?inline'
import sansSemibold from '../assets/fonts/ibm-plex-sans-latin-600-normal.woff2?inline'

// The PR Sift theme is set in Inter, and PR Sift's own pages in the website's IBM Plex Sans. Both are bundled, so nothing
// loads from another host. They are added from memory with the FontFace API: github.com's content security policy blocks
// font URLs it does not list, and fonts declared inside a shadow root are ignored. The names are ours, so no site uses them.
type Face = [family: string, url: string, weight: string]
const THEME: Face[] = [['PR Sift Inter', inter, '100 900']]
const PAGES: Face[] = [
  ['PR Sift Plex Sans', sans, '400'],
  ['PR Sift Plex Sans', sansMedium, '500'],
  ['PR Sift Plex Sans', sansSemibold, '600'],
]

const bytes = (dataUrl: string) => Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0))

const installed = new Set<Face[]>()

function install(faces: Face[], fonts: FontFaceSet | undefined) {
  if (installed.has(faces) || !fonts || typeof FontFace !== 'function') return
  installed.add(faces)
  for (const [family, url, weight] of faces) {
    fonts.add(new FontFace(family, bytes(url), { weight, style: 'normal', display: 'swap' }))
  }
}

/** For the PR Sift theme. */
export const installThemeFont = (fonts: FontFaceSet | undefined = document.fonts) => install(THEME, fonts)
/** For the pages, cards and tips of PR Sift itself, whatever the theme. */
export const installFonts = (fonts: FontFaceSet | undefined = document.fonts) => install(PAGES, fonts)
