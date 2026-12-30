// Films of the real extension in media/films, and the window on a colour that shows them. Each one is the whole window, so the
// window here takes the film's own shape. `at` is where each step of a feature starts, in seconds.
export const FILMS = {
  list: { size: [1180, 700], label: 'Ticking two pull requests, labelling them and approving them together' },
  pulls: { size: [1180, 700], label: 'Filtering the pull request list by a label, opening one and moving to the next' },
  hide: { size: [1060, 740], at: [0, 1, 5.4], label: 'Hiding folders and lock files with Shift-click until 10 files are left' },
  push: { size: [820, 740], label: 'A new push arrives, and only the three files it changed come back' },
  merge: { size: [820, 740], label: 'The squash and merge window, with Claude and Codex unchecked as co-authors' },
  note: { size: [900, 720], at: [0, 1.95, 6.8], label: 'Dragging over three lines and writing a private note' },
  img: { size: [1180, 700], label: 'An image before and after, side by side in the review' },
  ai: { size: [1180, 700], label: 'An assistant marking the files where only an import path changed as viewed' },
  filter: { size: [1180, 700], label: 'Showing only PHP files, then only the modified ones, then every file again' },
  copy: { size: [1180, 700], label: 'Opening the notes, picking an assistant and copying them as one prompt' },
}

const PULL = 'github.com/acme/storefront/pull/482/files'
const URLS = { pull: PULL, pulls: 'github.com/acme/storefront/pulls' }

const PUZZLE =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path transform="translate(1.5 1.5) scale(.86)" d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4c-1.1 0-2 .9-2 2v3.8h1.5a2.7 2.7 0 0 1 0 5.4H2V20c0 1.1.9 2 2 2h3.8v-1.5a2.7 2.7 0 0 1 5.4 0V22H17c1.1 0 2-.9 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z"/></svg>'

export function makeWindows({ media, esc, logo }) {
  const frame = (address, inner) =>
    `<div class="window"><div class="window-bar"><i></i><i></i><i></i><span>${address}</span>${PUZZLE}${logo('')}</div><div class="window-view">${inner}</div></div>`

  // main.js puts the video of the current theme in the window when it comes on screen.
  const film = (id, field, { url = 'pull' } = {}) => {
    const { size, label } = FILMS[id]
    return `<figure class="stage" data-film="${id}" style="--shape:${size.join('/')};--field:var(--${field})" aria-label="${esc(label)}">${frame(URLS[url], `<div class="bones"></div><noscript><video controls muted playsinline preload="none" src="${media(`films/${id}-light.mp4`)}"></video></noscript>`)}<button type="button" class="film-play" aria-label="Pause"></button></figure>`
  }

  const still = (name, alt, [width, height], attrs = '') =>
    ['light', 'dark']
      .map(
        (theme) =>
          `<img src="${media(`stills/${name}-${theme}.webp`)}" alt="${esc(alt)}" width="${width}" height="${height}" class="only-${theme}" loading="lazy" decoding="async" ${attrs}/>`,
      )
      .join('')

  const steps = (id, texts) =>
    `<ol class="steps">${texts.map((text, i) => `<li><button type="button" data-at="${FILMS[id].at[i]}"><i></i><b>${esc(text)}</b></button></li>`).join('')}</ol>`

  return { frame, film, still, steps }
}
