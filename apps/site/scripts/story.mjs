// Stories told by one window that stays in place while the page scrolls. src/story/player.js plays them; the words are here so
// that they are in the page itself.
import { STORIES, THEME_LENGTH, lengthOf } from '../src/story/shots.js'

export const CHAPTERS = [
  {
    id: 'one',
    field: 'sand',
    title: 'Three pages, now one window',
    // The three parts of the window, as big names. Each says what it is for while it is on the screen.
    names: [
      ['Code', 'Read and search the whole repository.'],
      ['Pull requests', 'What waits for you comes first.'],
      ['Review', 'Read, leave a note, approve, merge.'],
    ],
  },
  {
    id: 'code',
    field: 'blue',
    title: 'Your code, right in the browser.',
    steps: ['Open any repository', 'Read a file', 'Search every file', 'Land on the line'],
  },
  {
    id: 'tabs',
    field: 'yellow',
    title: 'Open a pull request. Then another.',
    steps: ['Each one is a tab', 'Write a note on a line', 'Look at the code, then come back'],
  },
  {
    id: 'side',
    field: 'purple',
    title: 'Two at a time, side by side.',
    steps: ['Open another file, the first stays', 'Drag one to the side', 'See what differs', 'Reviews do it too'],
  },
  {
    id: 'place',
    field: 'coral',
    title: 'Approve, merge or close. Right here.',
    steps: ['See what it waits for', 'And who approved it', 'Merge, without leaving'],
  },
]
export const THEMES = [
  ['prsift', 'PR Sift'],
  ['soft', 'Soft'],
  ['github', 'GitHub'],
  ['catppuccin', 'Catppuccin'],
  ['rose-pine', 'Rosé Pine'],
  ['tokyo-night', 'Tokyo Night'],
  ['everforest', 'Everforest'],
  ['gruvbox', 'Gruvbox'],
  ['mono', 'Mono'],
]

// How far the page scrolls while the window stays, and where the themes start, in heights of the screen.
const THEMES_FROM = lengthOf(STORIES.new)
const LENGTH = THEMES_FROM + THEMES.length * THEME_LENGTH

const OCTO =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z'

// Three windows as they are on GitHub today: one for the code, one for the pull requests and one for the review.
export function githubWindows({ icon }) {
  const top = (on) =>
    `<div class="gh-top"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${OCTO}"/></svg><span>acme / <b>storefront</b></span></div><div class="gh-nav">${['Code', 'Issues', 'Pull requests'].map((name) => `<span${name === on ? ' class="is-on"' : ''}>${name}</span>`).join('')}</div>`
  const page = (address, inner) =>
    `<div class="gh" aria-hidden="true"><div class="window-bar"><i></i><i></i><i></i><span>${address}</span></div>${inner}</div>`
  const files = [
    ['folder', 'app', 'Move the cart rules'],
    ['folder', 'config', 'Round once'],
    ['folder', 'resources', 'Pick a period'],
    ['folder', 'tests', 'Cover coupons'],
    ['file', 'README.md', 'How to start'],
  ]
  const pulls = [
    ['Pick a period and see its usage', '#482 by mona'],
    ['Round once, at the end', '#476 by alexrivera'],
    ['Explain how totals are built', '#468 by octo-dev'],
  ]
  const diff = [
    ['', "import { computed } from 'vue'"],
    ['-', 'const total = sum(rows)'],
    ['+', 'const total = computed(() =>'],
    ['+', '  round(sum(rows.value)))'],
    ['', 'defineProps<{ rows: Row[] }>()'],
  ]
  return [
    page(
      'github.com/acme/storefront',
      `${top('Code')}<ul class="gh-list">${files.map(([ic, name, text]) => `<li>${icon(ic, '')}<b>${name}</b><span>${text}</span></li>`).join('')}</ul>`,
    ),
    page(
      'github.com/acme/storefront/pulls',
      `${top('Pull requests')}<ul class="gh-list gh-pulls">${pulls.map(([title, by]) => `<li>${icon('git-pull-request', '')}<b>${title}</b><span>${by}</span></li>`).join('')}</ul>`,
    ),
    page(
      'github.com/acme/storefront/pull/482/files',
      `${top('Pull requests')}<div class="gh-diff"><p>resources/js/InvoiceTable.vue</p>${diff.map(([sign, code]) => `<code class="${sign === '+' ? 'is-add' : sign === '-' ? 'is-del' : ''}"><i>${sign}</i>${code.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code>`).join('')}</div>`,
    ),
  ].join('')
}

// Without scripts the words stand one under the other, on a colour.
const PLAIN = `<noscript><style>.story{height:auto}.story-stage{position:static;height:auto;padding-bottom:80px}.story-opening{position:static}.story-inner{display:block;height:auto;padding-top:60px}.gh,.story-window{display:none}.story-words{gap:48px}.chapter{grid-area:auto;opacity:1;visibility:visible;translate:none}.names li{opacity:1}.show{position:static;opacity:1;visibility:visible;margin-top:20px}</style></noscript>`
const chapter = (esc, heading, { id, field, title, steps, names }) =>
  `<div class="chapter${names ? ' chapter-parts' : ''}" data-chapter="${id}" data-field="${field}"><${heading}>${esc(title)}</${heading}>
        <ol>${names ? names.map(([name, text]) => `<li><b>${esc(name)}</b><span><i>${esc(text)}</i></span></li>`).join('') : steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol></div>`
const appWindow = (logo, address) =>
  `<div class="window story-window" aria-hidden="true"><div class="window-bar"><i></i><i></i><i></i><span>${address}</span>${logo('')}</div><div class="window-view"><div class="bones"></div><div class="story-screens"></div><svg class="story-pointer" viewBox="0 0 28 28"><path d="M6 3.5v18.2l4.7-4.4 3 6.9 3.4-1.5-3-6.8h6.6L6 3.5z"/></svg><i class="story-press"></i></div></div>`
const anchor = (id, from) => `<span id="${id}" class="story-anchor" style="--from:${from.toFixed(2)}"></span>`

export function storySection({ esc, icon, title, version, heading = 'h2', logo }) {
  return `<section class="story" id="new" data-story="new" style="--length:${LENGTH.toFixed(2)}">${PLAIN}${anchor('themes', THEMES_FROM + THEME_LENGTH * 0.9)}
    <div class="story-stage">
      <i class="story-ground"></i><i class="story-ground is-next"></i>
      <div class="story-opening"><p>What’s new<span class="version">${esc(version)}</span></p><${heading}>${esc(title)}</${heading}></div>
      <div class="story-inner">
        <div class="story-words">
      ${CHAPTERS.map((one) => chapter(esc, 'h3', one)).join('\n      ')}
      <div class="chapter chapter-themes" data-chapter="themes"><h3 class="sr-only">Nine themes</h3>
        <div role="group" aria-label="Themes">${THEMES.map(([id, name]) => `<button type="button" data-look="${id}">${esc(name)}</button>`).join('')}</div></div>
        </div>
        ${appWindow(logo, 'github.com/acme/storefront')}
      </div>
      ${githubWindows({ icon })}
    </div>
  </section>`
}

// One review from the list to the merge: each chapter is a feature.
export function reviewSection({ esc, logo, features }) {
  const { shots } = STORIES.review
  const from = (id) => {
    const index = shots.findIndex((shot) => shot.chapter === id)
    return shots.slice(0, index).reduce((sum, shot) => sum + shot.length, 0) + (index ? 0.43 : 0)
  }
  return `<section class="story" id="features" data-story="review" style="--length:${lengthOf(STORIES.review).toFixed(2)}">${PLAIN}${features.map(({ id }) => anchor(id, from(id))).join('')}
    <div class="story-stage">
      <i class="story-ground"></i><i class="story-ground is-next"></i>
      <div class="story-inner">
        <div class="story-words">
      ${features.map((one) => chapter(esc, 'h2', one)).join('\n      ')}
        </div>
        ${appWindow(logo, 'github.com/acme/storefront/pulls')}
      </div>
    </div>
  </section>`
}

// Big names, and beside them a drawing of the one you are at.
export function namesSection({ esc, title, items }) {
  return `<section class="story names-story" id="small" data-names style="--length:${(items.length * 0.2).toFixed(2)}">${PLAIN}
    <div class="story-stage" data-ground>
      <div class="story-inner">
        <div class="names"><h2>${esc(title)}</h2><ul>${items.map(({ name, field }, i) => `<li data-field="${field}"${i ? '' : ' class="is-now"'}><button type="button">${esc(name)}</button></li>`).join('')}</ul></div>
        <div class="shows">${items.map(({ text, art }, i) => `<div class="show${i ? '' : ' is-now'}">${art}<p>${esc(text)}</p></div>`).join('')}</div>
      </div>
    </div>
  </section>`
}
