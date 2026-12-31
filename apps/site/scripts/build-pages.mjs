import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CHECKED, FEATURES, compare, prSift } from './compare.mjs'
import { DEMO_URL, buildDemo } from './demo.mjs'
import { FILMS, makeWindows } from './films.mjs'
import { AUTHOR, INSTALL_URL, LAST_STORE_RATING, REPO_URL, SITE_URL, brand, guides, home, storeLink } from './content.mjs'
import { smallArt } from './small-things.mjs'
import { EARLIER, HIGHLIGHTS, RELEASES, STORIES } from './releases.mjs'

const here = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url))
const BASE = process.env.SITE_BASE ?? '/'
const link = (path = '') => (/^https?:/.test(path) ? path : BASE + path)
const media = (path) => `${BASE}media/${path}`
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const YEAR = new Date().getFullYear()
const VERSION = JSON.parse(readFileSync(here('../extension/manifest.json'), 'utf8')).version
const EXTENSION_DIST = here('../extension/dist')
// The extension reads the pull request from the URL path, so the demo needs the site at the domain root.
const HAS_DEMO = BASE === '/' && existsSync(`${EXTENSION_DIST}/content.js`)

const GITHUB_PATH =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z'

function icon(name, cls = 'size-5') {
  // Competitor logos kept in the repository, so no page loads them from another host.
  if (name.startsWith('logo:'))
    return readFileSync(here(`assets/brands/${name.slice(5)}.svg`), 'utf8').replace('<svg ', `<svg class="${cls}" aria-hidden="true" `)
  if (name === 'github')
    return `<svg viewBox="0 0 16 16" class="${cls}" fill="currentColor" aria-hidden="true"><path d="${GITHUB_PATH}"/></svg>`
  return readFileSync(here(`node_modules/lucide-static/icons/${name}.svg`), 'utf8')
    .replace(/<!--.*?-->\s*/s, '')
    .replace(/class="[^"]*"/, `class="${cls}" aria-hidden="true"`)
    .replace(/\s*width="24"\s*height="24"/, '')
    .replace(/\n\s*/g, ' ')
}

const VENDORED_BRANDS = new Set(['microsoftedge', 'openai', 'antigravity'])
const brandIcon = (slug, cls = 'size-5') => {
  const path = VENDORED_BRANDS.has(slug) ? here(`assets/brands/${slug}.svg`) : here(`node_modules/simple-icons/icons/${slug}.svg`)
  return readFileSync(path, 'utf8')
    .replace('<svg ', `<svg class="${cls}" fill="currentColor" aria-hidden="true" `)
    .replace(/<title>.*?<\/title>/, '')
}

// The same setups as Settings, AI in the extension (mcpClients.ts).
const MCP_SERVER = 'https://github.com/haythamasalama/pr-sift/releases/latest/download/pr-sift-mcp.tgz'
const mcpConfig = (extra = {}) =>
  JSON.stringify({ mcpServers: { 'pr-sift': { ...extra, command: 'npx', args: ['-y', MCP_SERVER] } } }, null, 2)
const MCP_CLIENTS = [
  ['claude', 'Claude Code', 'Then run this once in a terminal', `claude mcp add pr-sift --scope user -- npx -y ${MCP_SERVER}`],
  ['openai', 'Codex', 'Then run this once in a terminal', `codex mcp add pr-sift -- npx -y ${MCP_SERVER}`],
  ['antigravity', 'Antigravity', 'Then run this once in a terminal', `agy mcp add pr-sift -- npx -y ${MCP_SERVER}`],
  ['cursor', 'Cursor', 'Then add this to ~/.cursor/mcp.json', mcpConfig({ type: 'stdio' })],
  ['githubcopilot', 'Copilot CLI', 'Then run this once in a terminal', `copilot mcp add pr-sift -- npx -y ${MCP_SERVER}`],
]

const MARK = 'M22 28h56L57 53v20l-14-7V53L22 28Z'
const logo = (cls = 'size-7') =>
  `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true"><rect width="100" height="100" rx="22" class="fill-ink"/><path d="${MARK}" fill="none" class="stroke-paper" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const logoFile = (bg, fg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${bg}"/><path d="${MARK}" fill="none" stroke="${fg}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`

const BUTTON = {
  primary: 'bg-ink text-paper hover:opacity-85',
  secondary: 'bg-paper shadow-[inset_0_0_0_1px_var(--edge)] text-ink hover:bg-well-hover',
}

const button = (href, text, variant = 'primary', size = 'md') =>
  `<a href="${href}" class="inline-flex items-center gap-2 font-medium transition-colors ${size === 'lg' ? 'h-12 rounded-[14px] px-6 text-base' : 'h-11 rounded-xl px-[18px] text-[15px]'} ${BUTTON[variant]}">${text}</a>`

async function readStoreRating() {
  const page = await fetch(`${INSTALL_URL}?hl=en`, { signal: AbortSignal.timeout(8000) })
    .then((res) => (res.ok ? res.text() : ''))
    .catch(() => '')
  const id = INSTALL_URL.split('/').pop()
  const match = new RegExp(`Average rating ([\\d.]+) out of 5 stars\\.[\\s\\S]{0,1500}?${id}/reviews`).exec(page)
  if (match) return Number(match[1])
  console.warn(`Chrome Web Store rating not found, using ${LAST_STORE_RATING}`)
  return LAST_STORE_RATING
}

const STORE_RATING = await readStoreRating()

const installButton = (place, size = 'lg') =>
  button(
    storeLink(place),
    `${brandIcon('googlechrome', size === 'lg' ? 'size-5' : 'size-4')}${esc(size === 'lg' ? home.hero.install : home.hero.cta)}`,
    'primary',
    size,
  )

const githubButton = () => button(REPO_URL, `${icon('github', 'size-4')}${esc(home.hero.secondary)}`, 'secondary', 'lg')

const rating = () => {
  const full = Math.round(STORE_RATING)
  const stars = Array.from({ length: 5 }, (_, i) => icon('star', `size-4 ${i < full ? 'fill-current' : ''}`)).join('')
  return `<a href="${INSTALL_URL}/reviews" class="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted hover:text-ink"><span class="inline-flex text-ink">${stars}</span><span><span class="font-semibold text-ink">${STORE_RATING.toFixed(1)}</span> out of 5 on the Chrome Web Store</span></a>`
}

const { frame, film, still, steps } = makeWindows({ media, esc, logo })

const iconBox = (name, cls = 'size-9') =>
  `<span class="flex ${cls} shrink-0 items-center justify-center rounded-xl panel">${icon(name, 'size-[18px]')}</span>`

const BROWSERS = [
  ['googlechrome', 'Chrome'],
  ['microsoftedge', 'Edge'],
  ['brave', 'Brave'],
  ['arc', 'Arc'],
  ['dia', 'Dia'],
  ['opera', 'Opera'],
  ['vivaldi', 'Vivaldi'],
]

const browsers = (cls = '') =>
  `<ul class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm ${cls}" aria-label="Supported browsers">
    ${BROWSERS.map(([slug, name]) => `<li class="inline-flex items-center gap-1.5">${slug === 'dia' ? `<img src="${link('brand/dia.svg')}" alt="" class="size-5 rounded grayscale" />` : brandIcon(slug)}${name}</li>`).join('')}
  </ul>`

const NAV = [
  ['What’s new', 'whats-new/'],
  ['Changelog', 'changelog/'],
]

const header = (path) => `<header class="top-bar">
    <nav class="menu" aria-label="Main"><i class="menu-mark"></i>
      <a href="${link()}" class="menu-home" aria-label="PR Sift, home">${logo('')}<b>PR Sift</b></a>
      ${NAV.map(([label, href]) => `<a href="${link(href)}"${href === path ? ' aria-current="page"' : ''} class="menu-link">${label}</a>`).join('\n      ')}
      <a href="${storeLink('header')}" class="menu-add">${brandIcon('googlechrome', '')}${esc(home.hero.cta)}</a>
    </nav>
  </header>`

const SIGNATURE = readFileSync(here('assets/haythamasalama-signature.svg'), 'utf8').replace('<svg ', '<svg class="h-[22px] w-11" ')

const FOOTER = [
  [
    'Product',
    [
      ['What’s new', 'whats-new/'],
      ['Changelog', 'changelog/'],
      ['Features', '#features'],
      ['Themes', '#themes'],
    ],
  ],
  [
    'Guides',
    [
      ['Review a large pull request', 'guides/review-large-pull-requests/'],
      ['Review AI-written code', 'guides/self-review-ai-generated-pull-requests/'],
      ['Connect your AI', 'guides/connect-your-ai-assistant-mcp/'],
      ['All guides', 'guides/'],
    ],
  ],
  [
    'Compare',
    [
      ['GitHub Files changed', 'compare/github-files-changed/'],
      ['Refined GitHub', 'compare/refined-github/'],
      ['Octotree', 'compare/octotree/'],
      ['All tools', 'compare/'],
    ],
  ],
  [
    'Project',
    [
      ['GitHub', REPO_URL],
      ['Report a bug', `${REPO_URL}/issues/new/choose`],
      ['Brand', 'brand/'],
    ],
  ],
]

function footer() {
  const legal = 'px-3 leading-none text-ink/80 hover:text-ink'
  const theme = `<div class="foot-theme" role="group" aria-label="Theme">${[
    ['system', 'monitor', 'Same as my device'],
    ['light', 'sun', 'Light'],
    ['dark', 'moon', 'Dark'],
  ]
    .map(
      ([mode, name, label]) =>
        `<button type="button" data-theme-choice="${mode}" title="${label}" aria-label="${label}">${icon(name, 'size-4')}</button>`,
    )
    .join('')}</div>`
  return `<footer class="foot">
    <div class="foot-cta">
      <h2>Make your next big<br />review the easy one.</h2>
      <div>${installButton('footer')}${rating()}</div>
    </div>
    <div class="foot-columns">
      <a href="${link()}" class="foot-brand" aria-label="PR Sift, home">${logo('')}<b>PR Sift</b></a>
      ${FOOTER.map(([title, items]) => `<div><p>${title}</p><ul>${items.map(([label, href]) => `<li><a href="${link(href)}">${esc(label)}</a></li>`).join('')}</ul>${title === 'Project' ? theme : ''}</div>`).join('\n      ')}
    </div>
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-line pt-5 text-sm">
      <p class="text-muted">Copyright © ${YEAR} ${AUTHOR.name}. MIT license.</p>
      <nav aria-label="Legal" class="-ml-3 flex flex-wrap items-center gap-y-3">
        <a href="${link('privacy/')}" class="${legal}">Privacy Policy</a>
        <a href="${REPO_URL}/blob/main/LICENSE" class="border-l border-line ${legal}">License</a>
        <a href="${AUTHOR.x}" aria-label="${AUTHOR.name} on X" title="X" class="ml-2 flex size-8 items-center justify-center rounded-full bg-badge text-ink/80 hover:text-ink">${brandIcon('x', 'size-3.5')}</a>
        <a href="${AUTHOR.url}" rel="author" aria-label="${AUTHOR.name}" title="${AUTHOR.name}" class="signature ml-4">${SIGNATURE}</a>
      </nav>
    </div>
  </footer>`
}

const THEME_SCRIPT = `<script>(function(){var m='system';try{m=localStorage.getItem('theme')||m}catch(e){}if(m!=='light'&&m!=='dark')m='system';var r=document.documentElement;r.dataset.theme=m;if(m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))r.classList.add('dark')})()</script>`

function layout({ path, title, description, body, jsonLd = [], type = 'website', alternates = [] }) {
  const url = SITE_URL + path
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${THEME_SCRIPT}
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${url}" />
    <link rel="icon" href="${link('favicon.ico')}" sizes="48x48" />
    <link rel="icon" href="${link('favicon.svg')}" type="image/svg+xml" />
    <link rel="icon" href="${link('favicon-96.png')}" type="image/png" sizes="96x96" />
    <link rel="apple-touch-icon" href="${link('apple-touch-icon.png')}" />
    <link rel="manifest" href="${link('site.webmanifest')}" />
    <link rel="alternate" type="application/atom+xml" title="PR Sift changelog" href="${SITE_URL}changelog/feed.xml" />
    ${path.endsWith('.html') || path === 'brand/' ? '' : `<link rel="alternate" type="text/markdown" title="This page as Markdown" href="${SITE_URL}${path ? path.replace(/\/$/, '.md') : 'index.md'}" />`}
    ${alternates.map(([type, href, label]) => `<link rel="alternate" type="${type}" title="${esc(label)}" href="${href}" />`).join('\n    ')}
    <meta name="theme-color" content="#f9f9f9" data-light="#f9f9f9" data-dark="#131416" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#131416" data-light="#f9f9f9" data-dark="#131416" media="(prefers-color-scheme: dark)" />
    <meta name="author" content="${AUTHOR.name}" />
    <meta property="og:type" content="${type}" />
    <meta property="og:site_name" content="PR Sift" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE_URL}media/og.png" />
    <meta property="og:image:width" content="2400" />
    <meta property="og:image:height" content="1260" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${SITE_URL}media/og.png" />
    ${jsonLd.map((data) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`).join('\n    ')}
    <link rel="stylesheet" href="/src/style.css" />
    <script type="module" src="/src/main.js"></script>
  </head>
  <body class="font-sans text-ink antialiased">
    ${header(path)}
    <main>${body}</main>
    ${footer()}
  </body>
</html>
`
}

const breadcrumb = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + path })),
})

const faqLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
})

const appLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PR Sift',
  applicationCategory: 'DeveloperApplication',
  applicationSubCategory: 'Code review',
  operatingSystem: 'Chrome, Edge, Brave, Arc, Dia, Opera, Vivaldi',
  description: home.description,
  url: SITE_URL,
  downloadUrl: INSTALL_URL,
  softwareHelp: SITE_URL + 'guides/',
  releaseNotes: SITE_URL + 'changelog/',
  softwareVersion: VERSION,
  license: 'https://opensource.org/license/mit',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  image: SITE_URL + 'media/og.png',
  screenshot: ['home', 'look-github', 'look-soft', 'look-mono'].map((n) => SITE_URL + `media/stills/${n}-light.webp`),
  featureList: [...home.features, home.themes, home.mcp].map((f) => f.title).concat(home.small.items.map(([name]) => name)),
  author: { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url },
}

const STATE = {
  yes: ['check', 'text-add', 'Yes'],
  partial: ['circle-dot', 'text-attention', 'Partly'],
  no: ['x', 'text-del', 'No'],
  unknown: ['minus', 'text-muted', 'Not listed'],
}
const stateIcon = ([state, note], cls = 'size-4') =>
  `<span class="inline-flex ${STATE[state][1]}" title="${esc(note)}">${icon(STATE[state][0], cls)}<span class="sr-only">${esc(STATE[state][2])}: ${esc(note)}</span></span>`
const score = (values) => FEATURES.reduce((sum, [key]) => sum + (values[key][0] === 'yes' ? 1 : values[key][0] === 'partial' ? 0.5 : 0), 0)

// The rows a visitor asks about first. The rest is one press away.
const MAIN_ROWS = ['extension', 'combine', 'saved', 'reset', 'notes', 'merge', 'mcp', 'themes', 'openSource', 'price']
const STATE_MARK = {
  yes: ['yes', '<path d="M4.5 10.5l3.6 3.6 7.4-8"/>'],
  partial: ['partly', '<circle cx="10" cy="10" r="5.5"/><path class="half" d="M10 4.5a5.5 5.5 0 0 0 0 11z"/>'],
  no: ['no', '<path d="M6.5 10h7"/>'],
}
STATE_MARK.unknown = STATE_MARK.no
const mark = (state) =>
  `<span class="mark mark-${STATE_MARK[state][0]}"><svg viewBox="0 0 20 20" aria-hidden="true">${STATE_MARK[state][1]}</svg></span>`

function matrix() {
  const columns = [prSift, ...compare]
  const main = MAIN_ROWS.map((key) => FEATURES.find(([k]) => k === key))
  const rows = [...main, ...FEATURES.filter((f) => !main.includes(f))]
  const head = ({ name, slug, avatar }) =>
    `<th scope="col">${avatar ? icon(avatar, '') : logo('')}${slug ? `<a href="${link(`compare/${slug}/`)}">${esc(name)}</a>` : esc(name)}</th>`
  const cell = ([state, note]) =>
    `<td title="${esc(`${STATE[state][2]}: ${note}`)}">${mark(state)}<span class="sr-only">${esc(`${STATE[state][2]}: ${note}`)}</span></td>`
  // On a phone the table shows PR Sift next to one tool, and these pick the tool.
  const tools = compare
    .map((c, i) => `<button type="button" data-tool="${i + 1}" aria-pressed="${i === 0}">${icon(c.avatar, '')}${esc(c.name)}</button>`)
    .join('')
  return `<div class="versus-tools" role="group" aria-label="Compare PR Sift with">${tools}</div>
      <div class="versus-box"><table class="versus" data-shown="1">
        <thead><tr><td></td>${columns.map(head).join('')}</tr></thead>
        <tbody>
          ${rows.map(([key, ic, label], i) => `<tr${i < main.length ? '' : ' data-more hidden'}><th scope="row"><span>${icon(ic, '')}${esc(label)}</span></th>${columns.map((c) => cell(c.values[key])).join('')}</tr>`).join('\n          ')}
        </tbody>
      </table><div class="versus-key"><button type="button" class="soft-button" data-all-rows>Show all ${rows.length} rows</button><p>${mark('yes')}Yes${mark('partial')}Partly${mark('no')}No, or not listed</p></div></div>`
}
const checkedDates = () => {
  const dates = [...new Set([CHECKED, ...compare.map((c) => c.checked).filter(Boolean)])]
  // "10 and 16 November 2026", not the month and the year twice.
  const month = dates[0].split(' ').slice(1).join(' ')
  const sameMonth = dates.every((date) => date.endsWith(month))
  return sameMonth ? `${dates.map((date) => date.split(' ')[0]).join(' and ')} ${month}` : dates.join(' and ')
}

// The real extension on a demo pull request, in a window as wide as a laptop's (main.js scales it to fit).
const liveDemo = () => `<div id="try" class="demo" data-live-demo>
        <div class="window-bar"><i></i><i></i><i></i><a href="${REPO_URL}" target="_blank" rel="noopener">${REPO_URL.replace('https://', '')}</a><a href="${DEMO_URL}" aria-label="Open the demo in full screen" title="Full screen" class="demo-full">${icon('maximize-2', '')}</a></div>
        <div class="demo-view" data-live-frame data-src="${DEMO_URL}"><div class="bones"></div>
          <noscript>${still('home', 'A pull request reviewed in PR Sift', [1320, 783])}</noscript>
        </div>
      </div>`

const mcpTabs = () => `<div role="group" aria-label="Your assistant" class="flex flex-wrap gap-2">
          ${MCP_CLIENTS.map(([slug, name], i) => `<button type="button" data-mcp-tab="${i}" aria-pressed="${i === 0}" class="inline-flex cursor-pointer items-center gap-2 rounded-xl panel px-4 py-2.5 text-[15px] font-medium transition-colors hover:bg-well-hover aria-pressed:bg-ink aria-pressed:text-paper">${brandIcon(slug, 'size-[18px]')}${esc(name)}</button>`).join('\n          ')}
        </div>`

const mcpCommands = (setup) =>
  MCP_CLIENTS.map(
    ([, , how, code], i) => `<div data-mcp-pane="${i}"${i ? ' hidden' : ''}>
              <p class="text-sm text-muted">${esc(setup)} ${esc(how)}:</p>
              <div class="mt-2.5 flex items-start gap-2 rounded-xl bg-paper py-1.5 pr-1.5 pl-3.5">
                <pre class="min-w-0 flex-1 py-1 font-mono text-[13px] leading-5 break-all whitespace-pre-wrap">${esc(code)}</pre>
                <button type="button" data-mcp-copy aria-label="Copy" title="Copy" class="group flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-well hover:text-ink">${icon('copy', 'size-4 group-data-done:hidden')}${icon('check', 'hidden size-4 text-add group-data-done:block')}</button>
              </div>
            </div>`,
  ).join('\n            ')

const mcpSetup = (setup) => `<div data-mcp>${mcpTabs()}<div class="mt-4 rounded-3xl panel p-5 sm:p-6">${mcpCommands(setup)}</div></div>`

const releaseOf = (version) => RELEASES.find((r) => r.version === version)
const fold = (q, a) =>
  `<details class="group py-5"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">${esc(q)}<span class="text-muted transition-transform group-open:rotate-45">${icon('plus', 'size-5')}</span></summary><p class="mt-3 max-w-prose leading-relaxed text-muted">${esc(a)}</p></details>`

function newsSection() {
  const [latest] = STORIES
  const [first] = HIGHLIGHTS
  const also = releaseOf(latest.version).items.filter(([, name]) => !HIGHLIGHTS.some((h) => h.item === name))
  return `<section class="news wrap" id="new"><span id="mcp"></span>
      <div class="news-head"><div><h2>What’s new</h2><p class="version-line"><span class="version">${latest.version}</span><b>${esc(latest.title)}</b></p></div><a class="soft-button" href="${link('whats-new/')}">Read the full story</a></div>
      <div class="deck"><i></i><i></i>${film(first.film, first.field, first)}</div>
      <ol class="steps">${HIGHLIGHTS.map((h) => `<li><button type="button" data-film="${h.film}" data-field="${h.field}"><i></i><b>${esc(h.title)}</b><span>${esc(h.text)}</span></button></li>`).join('')}</ol>
      ${also.length ? `<ul class="also" aria-label="Also in this version">${also.map(([ic, name]) => `<li>${icon(ic, '')}${esc(name)}</li>`).join('')}</ul>` : ''}
      <ul class="earlier">${EARLIER.map(({ version, still: name, field }) => {
        const { title, text, items } = releaseOf(version)
        return `<li><a href="${link('changelog/')}#${releaseId(version)}"><figure style="--field:var(--${field})">${still(`past-${name}`, '', [840, 498])}</figure><div><em>${longDate(dateOf(version))}, version ${version}</em><b>${esc(title)}</b><p>${esc(text ?? items[0][2])}</p></div></a></li>`
      }).join('')}</ul>
    </section>`
}

function homePage() {
  const h = home
  const [list, hide, push, merge, note] = h.features
  const wide = (f) =>
    `<section class="feature wrap" id="${f.id}"><h2>${esc(f.title)}</h2><p class="lead">${esc(f.lead)}</p>${film(f.film, f.field, { url: 'pulls' })}</section>`
  const split = (f, side = '') =>
    `<section class="split wrap ${side}" id="${f.id}"><div class="split-text"><h2>${esc(f.title)}</h2><p class="lead">${esc(f.lead)}</p>${steps(f.film, f.steps)}</div>${film(f.film, f.field)}</section>`
  const card = (f) =>
    `<article class="card" id="${f.id}"><div class="card-text"><h2>${esc(f.title)}</h2><p>${esc(f.lead)}</p></div>${film(f.film, f.field)}</article>`
  const looks = `<section class="feature wrap" id="themes"><h2>${esc(h.themes.title)}</h2><p class="lead">${esc(h.themes.lead)}</p>
      <div class="looks" role="group" aria-label="Themes">${h.themes.looks.map(([id, name], i) => `<button type="button" data-look="${id}" aria-pressed="${i === 0}"><span>${still(`mini-${id}`, '', [480, 430])}</span><b>${name}</b></button>`).join('')}</div>
      <figure class="stage" style="--field:var(--sand)">${frame('github.com/acme/storefront/pull/482/files', h.themes.looks.map(([id, name], i) => `<div data-look-view="${id}"${i ? ' hidden' : ''}>${still(`look-${id}`, `The review in the ${name} theme`, [1180, 700])}</div>`).join(''))}</figure>
    </section>`
  const body = `<section class="hero wrap">
      <div class="@container mx-auto flex max-w-3xl flex-col items-center text-center">
        <a href="${link('whats-new/')}" class="inline-flex items-center gap-2 rounded-full panel py-1 ps-1 pe-3 text-sm hover:bg-well-hover"><span class="rounded-full bg-ink px-2 py-0.5 font-mono text-xs font-medium text-paper">v${VERSION}</span>See what’s new${icon('chevron-right', 'size-3.5 text-muted')}</a>
        <h1 class="hero-diff mt-7 font-mono leading-[1.25] font-medium tracking-tight whitespace-nowrap">
          <span class="flex gap-3 rounded-t-[10px] bg-del-bg px-3 py-2"><span class="select-none text-del" aria-hidden="true">−</span><span>Scroll 214 changed files.</span></span>
          <span class="flex gap-3 rounded-b-[10px] bg-add-bg px-3 py-2"><span class="select-none text-add" aria-hidden="true">+</span><span>Review the 12 that matter.</span></span>
        </h1>
        <p class="mt-7 max-w-xl text-lg leading-relaxed text-muted">${esc(h.hero.lead)}</p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          ${installButton('hero')}
          ${githubButton()}
        </div>
        <div class="mt-4">${rating()}</div>
        <div class="mt-10">${browsers('justify-center')}</div>
      </div>
      ${HAS_DEMO ? liveDemo() : `<div class="demo">${still('home', 'A pull request reviewed in PR Sift', [1320, 783])}</div>`}
    </section>
    ${newsSection()}
    <div id="features">
    ${wide(list)}
    ${split(hide)}
    <section class="pair wrap">${card(push)}${card(merge)}</section>
    ${split(note, 'split-flip')}
    ${looks}
    </div>
    <section class="small-things"><div class="wrap"><h2>${esc(h.small.title)}</h2><dl>${h.small.items.map(([name, text, art]) => `<div>${smallArt(icon)[art]}<dt>${esc(name)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl></div></section>
    <section class="feature wrap" id="compare"><h2>PR Sift and the tools you know</h2><p class="lead">From each tool’s official pages, checked ${checkedDates()}.</p>${matrix()}</section>
    <section class="feature wrap" id="source-code">
      <div class="grid gap-12 lg:grid-cols-12">
        <div class="lg:col-span-5">
          <h2>${esc(h.openSource.title)}</h2><p class="lead">${esc(h.openSource.text)}</p>
          <p class="mt-8 flex gap-3">${icon('shield-check', 'mt-0.5 size-5 shrink-0')}<span><span class="block font-medium">${esc(h.privacy.title)}</span><span class="text-muted">${esc(h.privacy.text)}</span></span></p>
        </div>
        <ul class="grid gap-3 self-start sm:grid-cols-2 lg:col-span-7">
          ${h.openSource.links.map(([ic, label, href]) => `<li><a href="${link(href)}" class="flex items-center gap-3 rounded-2xl panel p-5 hover:bg-well-hover">${icon(ic, 'size-5')}<span class="font-medium">${esc(label)}</span>${icon('arrow-up-right', 'ms-auto size-4 text-muted')}</a></li>`).join('\n          ')}
        </ul>
      </div>
    </section>
    <section class="feature wrap" id="faq">
      <div class="grid gap-10 lg:grid-cols-12">
        <h2 class="lg:col-span-4">Questions</h2>
        <div class="divide-y divide-line border-y border-line lg:col-span-8">${h.faq.map(([q, a]) => fold(q, a)).join('')}</div>
      </div>
    </section>`
  return layout({ path: '', title: h.title, description: h.description, body, jsonLd: [appLd, faqLd(h.faq)] })
}

function whatsNewPage() {
  const scene = (s, heading = 'h3') => {
    const [w, height] = FILMS[s.film].size
    return `<section class="scene wrap${w / height < 1.5 ? ' scene-side' : ''}">${film(s.film, s.field, s)}<div class="scene-text"><${heading}>${esc(s.title)}</${heading}><div><p>${esc(s.text)}</p><p class="where">Where to find it <b>${esc(s.where)}</b></p>${s.assistants ? `<ul class="assistants">${MCP_CLIENTS.map(([slug, name]) => `<li>${brandIcon(slug, '')}${name}</li>`).join('')}</ul>` : ''}</div></div></section>`
  }
  const line = (version) =>
    `<p class="version-line"><span class="version">${version}</span><time datetime="${dateOf(version)}">${longDate(dateOf(version))}, ${dateOf(version).slice(0, 4)}</time></p>`
  const [latest, ...older] = STORIES
  const body = `<div class="issue wrap" id="${releaseId(latest.version)}">${line(latest.version)}<h1>${esc(latest.title)}</h1><p class="lead">${esc(latest.lead)}</p></div>
    ${latest.scenes.map((s) => scene(s, 'h2')).join('')}
    ${older.map((s) => `<div class="older" id="${releaseId(s.version)}"><div class="wrap">${line(s.version)}<h2>${esc(s.title)}</h2></div>${s.scenes.map((x) => scene(x)).join('')}</div>`).join('')}
    <p class="wrap mt-24 text-center"><a class="soft-button" href="${link('changelog/')}">See every version</a></p>`
  return layout({
    path: 'whats-new/',
    title: 'What’s new in PR Sift',
    description: `The newest things in PR Sift, shown on the real screens, and where to find each one. Latest: ${latest.version}, ${latest.title.toLowerCase()}.`,
    body,
    type: 'article',
    jsonLd: [
      breadcrumb([
        ['Home', ''],
        ['What’s new', 'whats-new/'],
      ]),
    ],
  })
}

function article({
  path,
  crumbs,
  kicker,
  title,
  description,
  metaDescription = description,
  body,
  jsonLd = [],
  wide = false,
  alternates = [],
}) {
  const content = `
    <div class="mx-auto ${wide ? 'max-w-6xl' : 'max-w-3xl'} px-6 pt-28 pb-24 sm:pt-36 sm:pb-32">
      <nav class="flex flex-wrap items-center gap-1.5 text-sm text-muted" aria-label="Breadcrumb">
        ${crumbs.map(([name, href], i) => (i < crumbs.length - 1 ? `<a href="${link(href)}" class="hover:text-ink">${esc(name)}</a>${icon('chevron-right', 'size-3.5')}` : `<span class="text-ink">${esc(name)}</span>`)).join('')}
      </nav>
      ${kicker ? `<p class="mt-8 text-sm text-muted">${esc(kicker)}</p>` : '<div class="mt-8"></div>'}
      <h1 class="mt-2 text-4xl leading-[1.04] font-semibold tracking-[-0.04em] sm:text-6xl">${esc(title)}</h1>
      <p class="mt-5 max-w-2xl text-lg leading-relaxed text-muted">${esc(description)}</p>
      ${body}
    </div>`
  return layout({
    path,
    // Search results cut a title near 65 characters, so a long one goes without the name, which they show above it anyway.
    title: title.length > 55 || title.includes('PR Sift') ? title : `${title} | PR Sift`,
    description: metaDescription,
    body: content,
    type: 'article',
    jsonLd: [breadcrumb(crumbs), ...jsonLd],
    alternates,
  })
}

const moreLinks = (title, items) => `<div class="mt-14 border-t border-line pt-8">
        <p class="text-sm font-medium">${title}</p>
        <ul class="mt-3 flex flex-col gap-2">${items.map(([href, text]) => `<li><a href="${link(href)}" class="inline-flex items-center gap-1.5 text-muted hover:text-ink">${icon('arrow-right', 'size-4')}${esc(text)}</a></li>`).join('')}</ul>
      </div>`

function guidePage(g) {
  const body = `
      ${g.setup ? `<div class="mt-10">${mcpSetup(home.mcp.setup)}</div>` : `<div class="mt-10">${film(g.film, 'yellow')}</div>`}
      <ol class="mt-12 flex flex-col gap-9">
        ${g.sections.map(([ic, h, p], i) => `<li class="flex gap-4">${iconBox(ic)}<div><h2 class="text-xl font-semibold tracking-tight"><span class="me-2 font-mono text-base text-muted">${i + 1}</span>${esc(h)}</h2><p class="mt-2 text-[17px] leading-relaxed text-muted">${esc(p)}</p></div></li>`).join('\n        ')}
      </ol>
      ${moreLinks(
        'More guides',
        guides.filter((o) => o.slug !== g.slug).map((o) => [`guides/${o.slug}/`, o.title]),
      )}`
  const howTo = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: g.title,
    description: g.description,
    tool: { '@type': 'HowToTool', name: 'PR Sift' },
    step: g.sections.map(([, stepName, text], i) => ({ '@type': 'HowToStep', position: i + 1, name: stepName, text })),
  }
  return article({
    path: `guides/${g.slug}/`,
    crumbs: [
      ['Home', ''],
      ['Guides', 'guides/'],
      [g.short, `guides/${g.slug}/`],
    ],
    kicker: 'Guide',
    title: g.title,
    description: g.description,
    body,
    jsonLd: [howTo],
  })
}

function listPage({ path, kicker, title, description, items, before = '' }) {
  const body = `${before}<ul class="mt-12 divide-y divide-line border-y border-line">${items
    .map(
      ([href, name, text, ic]) =>
        `<li><a href="${link(href)}" class="group flex gap-4 py-6">${ic ? iconBox(ic) : ''}<span><span class="block text-lg font-medium group-hover:underline">${esc(name)}</span><span class="mt-1 block text-muted">${esc(text)}</span></span></a></li>`,
    )
    .join('')}</ul>`
  return article({
    path,
    crumbs: [
      ['Home', ''],
      [title, path],
    ],
    kicker,
    title,
    description,
    body,
    wide: Boolean(before),
  })
}

function comparePage(c) {
  const ours = score(prSift.values)
  const theirs = score(c.values)
  const bar = (name, avatarHtml, value) =>
    `<div class="flex items-center gap-4">${avatarHtml}<div class="flex-1"><div class="flex justify-between text-sm"><span class="font-medium">${esc(name)}</span><span class="font-mono text-muted">${value}/${FEATURES.length}</span></div><div class="mt-2 h-2 overflow-hidden rounded-full bg-well-hover"><div class="h-full rounded-full bg-ink" style="width:${(value / FEATURES.length) * 100}%"></div></div></div></div>`
  const choose = (title, items, ic) =>
    `<div class="rounded-3xl panel p-6"><h2 class="flex items-center gap-2.5 text-xl font-semibold tracking-tight">${icon(ic, 'size-5')}${esc(title)}</h2><ul class="mt-4 flex flex-col gap-2.5 text-muted">${items.map((t) => `<li class="flex gap-2">${icon('check', 'mt-1 size-4 shrink-0 text-ink')}<span>${esc(t)}</span></li>`).join('')}</ul></div>`
  const body = `
      <div class="mt-10 grid gap-5 rounded-3xl panel p-6 sm:p-8">
        ${bar('PR Sift', logo('size-10 shrink-0'), ours)}
        ${bar(c.name, iconBox(c.avatar, 'size-10'), theirs)}
        <p class="text-sm text-muted">Features below with full support count as 1, partial as ½. Checked ${esc(c.checked ?? CHECKED)}.</p>
      </div>
      <div class="relative mt-10 overflow-x-auto rounded-3xl border border-line">
        <table class="w-full min-w-[620px] text-left text-[15px]">
          <thead class="panel text-sm"><tr><th class="px-4 py-3 font-medium">Feature</th><th class="px-4 py-3 font-medium"><span class="flex items-center gap-2">${logo('size-5')}PR Sift</span></th><th class="px-4 py-3 font-medium"><span class="flex items-center gap-2">${icon(c.avatar, 'size-5')}${esc(c.name)}</span></th></tr></thead>
          <tbody class="divide-y divide-line">
            ${FEATURES.map(([key, ic, label]) => `<tr><th scope="row" class="px-4 py-3 align-top font-normal"><span class="flex items-center gap-2.5">${icon(ic, 'size-4 shrink-0 text-muted')}${esc(label)}</span></th>${[prSift.values[key], c.values[key]].map((v) => `<td class="px-4 py-3 align-top"><span class="flex items-start gap-2">${stateIcon(v, 'mt-0.5 size-4 shrink-0')}<span class="${v[0] === 'unknown' ? 'text-muted' : ''}">${esc(v[1])}</span></span></td>`).join('')}</tr>`).join('\n            ')}
            ${(c.extra ?? []).map(([label, ic, ours2, theirs2]) => `<tr><th scope="row" class="px-4 py-3 align-top font-normal"><span class="flex items-center gap-2.5">${icon(ic, 'size-4 shrink-0 text-muted')}${esc(label)}</span></th><td class="px-4 py-3 align-top">${esc(ours2)}</td><td class="px-4 py-3 align-top">${esc(theirs2)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="mt-3 text-sm text-muted">From ${esc(c.name)}’s official pages on ${esc(c.checked ?? CHECKED)}. "Not listed" means we found nothing there, not that it is missing. Sources: ${c.sources.map((s) => `<a href="${s}" class="underline" rel="nofollow noopener">${esc(new URL(s).hostname)}</a>`).join(', ')}.</p>
      <h2 class="mt-14 text-2xl font-semibold tracking-tight">See it in PR Sift</h2>
      <div class="mt-5 flex flex-col gap-6">${c.showcase.map((id, i) => film(id, ['yellow', 'coral'][i])).join('')}</div>
      <div class="mt-14 grid gap-4 sm:grid-cols-2">${choose('Choose PR Sift if', c.choosePrSift, 'funnel')}${choose(`Choose ${c.name} if`, c.chooseThem, c.avatar)}</div>
      ${c.together ? `<p class="mt-5 flex gap-3 rounded-3xl panel p-6">${icon('info', 'mt-0.5 size-5 shrink-0')}<span>${esc(c.together)}</span></p>` : ''}
      <h2 class="mt-14 text-2xl font-semibold tracking-tight">Questions</h2>
      <div class="mt-4 divide-y divide-line border-y border-line">
        ${c.faq.map(([q, a]) => `<details class="group py-4"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">${esc(q)}<span class="text-muted transition-transform group-open:rotate-45">${icon('plus', 'size-4')}</span></summary><p class="mt-2 leading-relaxed text-muted">${esc(a)}</p></details>`).join('')}
      </div>
      ${moreLinks('Other comparisons', [...compare.filter((o) => o.slug !== c.slug).map((o) => [`compare/${o.slug}/`, `PR Sift vs ${o.name}`]), ['compare/', 'All tools side by side']])}`
  return article({
    path: `compare/${c.slug}/`,
    crumbs: [
      ['Home', ''],
      ['Compare', 'compare/'],
      [`vs ${c.name}`, `compare/${c.slug}/`],
    ],
    kicker: '',
    title: c.title,
    description: c.description,
    body,
    jsonLd: [faqLd(c.faq)],
  })
}

function parseChangelog() {
  const releases = []
  let release
  let section
  for (const line of readFileSync(fileURLToPath(new URL('../../../CHANGELOG.md', import.meta.url)), 'utf8').split('\n')) {
    const version = /^## (\S+)(?: - (.+))?$/.exec(line)
    const kind = /^### (.+)$/.exec(line)
    const item = /^- (\w+)(?: \((\w+)\))?: (.+)$/.exec(line)
    if (version) releases.push((release = { version: version[1], date: version[2] ?? '', sections: [] }))
    else if (kind && release) release.sections.push((section = { kind: kind[1], items: [] }))
    else if (item && section) section.items.push({ area: item[1], tag: item[2] ?? '', text: item[3] })
    else if (/^ {2,}\S/.test(line) && section?.items.length) section.items.at(-1).text += ` ${line.trim()}`
  }
  // A release that parses to nothing would go out as an empty entry.
  for (const r of releases) {
    if (r.date && !r.sections.some((s) => s.items.length)) throw new Error(`CHANGELOG.md: no items read for ${r.version}`)
  }
  return releases
}
const changelog = parseChangelog()
const areaLabel = ({ area, tag }) => (tag ? `${area} (${tag})` : area)
const releaseId = (version) => `v${version.replace(/\./g, '-')}`
const releaseUrl = (version) => `${SITE_URL}changelog/#${releaseId(version)}`
const released = changelog.filter((r) => r.date)
for (const { version } of released) {
  if (!RELEASES.some((r) => r.version === version)) throw new Error(`releases.mjs: no entry for ${version}`)
}
const dateOf = (version) => released.find((r) => r.version === version)?.date
const formatDate = (options) => (date) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options }).format(new Date(date))
const longDate = formatDate({ day: 'numeric', month: 'long' })
const monthName = formatDate({ month: 'long' })

function changelogMarkdown() {
  return `# PR Sift changelog

Every PR Sift release, newest first. Each item starts with the area it touches. Web page: ${SITE_URL}changelog/

${changelog
  .map(
    (r) =>
      `## ${r.version}${r.date ? ` - ${r.date}` : ''}\n\nLink: ${releaseUrl(r.version)}\n\n${r.sections.map((sec) => `### ${sec.kind}\n\n${sec.items.map((i) => `- ${areaLabel(i)}: ${i.text}`).join('\n')}`).join('\n\n')}`,
  )
  .join('\n\n')}
`
}

function changelogPage() {
  const told = new Set(STORIES.map((s) => s.version))
  const months = Map.groupBy(
    RELEASES.filter((r) => dateOf(r.version)),
    (r) => dateOf(r.version).slice(0, 7),
  )
  const full = (version) => {
    const { sections } = released.find((r) => r.version === version)
    return `<details class="every-change"><summary>Every change in ${version}</summary>${sections.map((s) => `<h4>${esc(s.kind)}</h4><ul>${s.items.map((i) => `<li><b>${esc(areaLabel(i))}</b> ${esc(i.text)}</li>`).join('')}</ul>`).join('')}</details>`
  }
  const when = ({ version }) =>
    `<p class="release-when"><a href="#${releaseId(version)}" class="version">${version}</a><time datetime="${dateOf(version)}">${longDate(dateOf(version))}</time></p>`
  const more = ({ version }) =>
    told.has(version) ? `<a class="release-more" href="${link('whats-new/')}#${releaseId(version)}">See it and where to find it</a>` : ''
  const big = (r) => `<article class="release" id="${releaseId(r.version)}">
            ${when(r)}<h3>${esc(r.title)}</h3>${r.text ? `<p class="lead">${esc(r.text)}</p>` : ''}
            ${r.film ? film(r.film, r.field, { url: r.film === 'pulls' ? 'pulls' : 'pull' }) : ''}
            <ul class="release-items">${r.items.map(([ic, name, text]) => `<li><span>${icon(ic, '')}</span><h4>${esc(name)}</h4><p>${esc(text)}</p></li>`).join('')}</ul>
            ${more(r)}${full(r.version)}
          </article>`
  const small = (r) => `<article class="release-small" id="${releaseId(r.version)}">
              <div><h4>${esc(r.title)}</h4>${when(r)}</div><p>${r.items.map(([, , text]) => esc(text)).join(' ')}</p>${more(r)}${full(r.version)}
            </article>`
  // What is worth a look comes first in its month, and the fixes of that month share one quiet panel under it.
  const month = ([id, list]) => {
    const [large, minor] = [list.filter((r) => r.items.length > 2), list.filter((r) => r.items.length < 3)]
    return `<section class="log-month" id="m${id}" aria-label="${monthName(id)} ${id.slice(0, 4)}">
        <h2>${monthName(id)} <span>${id.slice(0, 4)}</span></h2>
        <div>
          ${large.map(big).join('\n          ')}
          ${minor.length ? `<div class="log-minor"><h3>Smaller changes</h3>${minor.map(small).join('')}</div>` : ''}
        </div>
      </section>`
  }
  const body = `<div class="log wrap">
      <header><h1>Changelog</h1><p class="lead">Everything new in PR Sift, newest first.</p><p class="mt-7 flex flex-wrap gap-3"><a class="soft-button" href="${SITE_URL}changelog/feed.xml">${icon('rss', 'size-4')}Subscribe</a><a class="soft-button" href="${REPO_URL}/releases">${icon('github', 'size-4')}Releases on GitHub</a></p></header>
      ${[...months].map(month).join('\n      ')}
    </div>`
  return layout({
    path: 'changelog/',
    title: 'Changelog | PR Sift',
    description: `Release notes for every PR Sift version: what was added, changed and fixed.${released[0] ? ` Latest: ${released[0].version} (${released[0].date}).` : ''}`,
    body,
    type: 'article',
    jsonLd: [
      breadcrumb([
        ['Home', ''],
        ['Changelog', 'changelog/'],
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'PR Sift changelog',
        url: SITE_URL + 'changelog/',
        ...(released[0] ? { dateModified: released[0].date } : {}),
        about: { '@type': 'SoftwareApplication', name: 'PR Sift', url: SITE_URL, softwareVersion: VERSION },
        mainEntity: {
          '@type': 'ItemList',
          itemListOrder: 'https://schema.org/ItemListOrderDescending',
          numberOfItems: released.length,
          itemListElement: released.map((r, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'CreativeWork',
              name: `PR Sift ${r.version}`,
              url: releaseUrl(r.version),
              datePublished: r.date,
            },
          })),
        },
      },
    ],
  })
}

function changelogFeed() {
  const stamp = (date) => (date ? `${date}T00:00:00Z` : new Date().toISOString())
  const updated = stamp(changelog[0]?.date)
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>PR Sift changelog</title>
  <link href="${SITE_URL}changelog/" />
  <link rel="self" href="${SITE_URL}changelog/feed.xml" />
  <id>${SITE_URL}changelog/</id>
  <updated>${updated}</updated>
  <author><name>${AUTHOR.name}</name></author>
${changelog
  .map(
    (r) => `  <entry>
    <title>PR Sift ${esc(r.version)}</title>
    <link href="${releaseUrl(r.version)}" />
    <id>${releaseUrl(r.version)}</id>
    <updated>${stamp(r.date)}</updated>
    <content type="html">${esc(r.sections.map((s) => `<h3>${s.kind}</h3><ul>${s.items.map((i) => `<li>${areaLabel(i)}: ${i.text}</li>`).join('')}</ul>`).join(''))}</content>
  </entry>`,
  )
  .join('\n')}
</feed>
`
}

function brandPage() {
  const section = (title, inner) =>
    `<section class="mt-16"><h2 class="text-3xl font-semibold tracking-tight">${title}</h2>${inner}</section>`
  const note = (text) => `<p class="mt-4 max-w-2xl text-lg text-muted">${text}</p>`
  const logoCard = (file, name, cls) =>
    `<div class="flex flex-col items-center gap-6 rounded-3xl p-12 ${cls}"><img src="${link(`brand/${file}`)}" alt="PR Sift logo, ${name}" class="size-24" /><a href="${link(`brand/${file}`)}" download class="font-medium underline underline-offset-4">Download SVG</a></div>`
  const field = ([name, light, dark]) =>
    `<div><div class="flex h-24 overflow-hidden rounded-2xl"><span class="flex-1" style="background:${light}"></span><span class="flex-1" style="background:${dark}"></span></div><p class="mt-3 font-medium">${name}</p><p class="font-mono text-sm text-muted">${light} ${dark}</p></div>`
  const body = `
      ${section('Logo', `<div class="mt-6 grid gap-5 sm:grid-cols-2">${logoCard('pr-sift-logo.svg', 'black', 'bg-[#f3f3f3] text-black')}${logoCard('pr-sift-logo-light.svg', 'white', 'bg-[#1a1a1a] text-white')}</div>${note('A sieve: many files go in, the ones that matter come out. Black on light, white on dark. Please do not recolor it.')}`)}
      ${section('Name', note('Write <strong class="text-ink">PR Sift</strong>, with a space and a capital S.'))}
      ${section(
        'Colors',
        `<div class="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">${brand.colors.map(([name, hex]) => `<div><div class="h-24 rounded-2xl shadow-[0_0_0_1px_var(--line)]" style="background:${hex}"></div><p class="mt-3 font-medium">${name}</p><p class="font-mono text-sm text-muted">${hex}</p></div>`).join('')}</div>${note('Black, white and plain greys. Green and red only mean added and removed code.')}
      <div class="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-4">${brand.fields.map(field).join('')}</div>${note('One flat color goes behind a window, never on a button, a link or an icon. The second one is for dark mode.')}`,
      )}
      ${section('A window on a color', `<div class="mt-6">${film('hide', 'yellow')}</div>${note('Show the whole window, all four sides, with nothing cut or zoomed. One picture, one idea, few words.')}`)}
      ${section('Type', `<p class="mt-6 text-5xl font-semibold tracking-[-0.04em] sm:text-7xl">IBM Plex Sans</p><p class="mt-3 font-mono text-2xl">IBM Plex Mono</p>${note('Headings are semibold with tight spacing. Mono is for code and for the red and green headline.')}`)}
      ${section('Descriptions', `<dl class="mt-6 grid gap-5">${brand.descriptions.map(([k, v]) => `<div class="rounded-3xl panel p-6"><dt class="text-muted">${k}</dt><dd class="mt-2 text-lg">${esc(v)}</dd></div>`).join('')}</dl>`)}
      ${section(
        'Pictures and films',
        `<div class="mt-6 grid gap-5 sm:grid-cols-2">${home.themes.looks
          .slice(0, 4)
          .map(
            ([id, name]) =>
              `<a href="${media(`stills/look-${id}-light.webp`)}" download class="overflow-hidden rounded-2xl shadow-[0_0_0_1px_var(--line)]">${still(`look-${id}`, `PR Sift in the ${name} theme`, [1180, 700])}</a>`,
          )
          .join('')}</div>${note(
          `Films: ${Object.keys(FILMS)
            .map((id) => `<a href="${media(`films/${id}-light.mp4`)}" class="underline">${id}</a>`)
            .join(
              ', ',
            )}. Each has a dark copy that ends in -dark. Social image: <a href="${media('og.png')}" class="underline">og.png</a>.`,
        )}`,
      )}`
  return article({
    path: 'brand/',
    wide: true,
    crumbs: [
      ['Home', ''],
      ['Brand', 'brand/'],
    ],
    kicker: '',
    title: brand.title,
    description: brand.description,
    body,
  })
}

function privacyPage() {
  const inline = (text) =>
    esc(text.replace(/\s*\n\s*/g, ' '))
      .replace(/`([^`]+)`/g, '<code class="rounded bg-badge px-1">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-medium">$1</strong>')
  const table = (rows) => {
    const [head, , ...lines] = rows.split('\n').map((row) =>
      row
        .split('|')
        .slice(1, -1)
        .map((cell) => inline(cell.trim())),
    )
    return `<div class="mt-5 overflow-x-auto"><table class="w-full min-w-[520px] text-left"><thead><tr>${head.map((cell) => `<th class="py-2 pe-6 font-medium">${cell}</th>`).join('')}</tr></thead><tbody class="divide-y divide-line border-y border-line">${lines.map((cells) => `<tr>${cells.map((cell) => `<td class="py-3 pe-6 align-top text-ink/85">${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  }
  const html = readFileSync(fileURLToPath(new URL('../../../PRIVACY.md', import.meta.url)), 'utf8')
    .split(/\n{2,}/)
    .map((block) => {
      const b = block.trim()
      if (b.startsWith('# ')) return ''
      if (b.startsWith('## ')) return `<h2 class="mt-10 text-2xl font-semibold tracking-tight">${esc(b.slice(3))}</h2>`
      if (b.startsWith('|')) return table(b)
      if (/^[-*] /.test(b))
        return `<ul class="mt-4 list-disc ps-6 text-ink/85">${b
          .slice(2)
          .split(/\n[-*] /)
          .map((item) => `<li class="mt-1.5">${inline(item)}</li>`)
          .join('')}</ul>`
      return `<p class="mt-4 leading-relaxed text-ink/85">${inline(b)}</p>`
    })
    .join('\n')
  return article({
    path: 'privacy/',
    crumbs: [
      ['Home', ''],
      ['Privacy', 'privacy/'],
    ],
    kicker: '',
    title: 'Privacy policy',
    description: 'What PR Sift stores, where it stays, and what it never sends.',
    body: `<div class="mt-6">${html}</div>`,
  })
}

// Every page has the same content as plain Markdown, linked from its <head> and from llms.txt, for AI agents.
const mdPath = (path) => (path ? path.replace(/\/$/, '.md') : 'index.md')
const mdLink = (path) => SITE_URL + mdPath(path)
const mdFaq = (items) => items.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')
const mdPoints = (points) => points.map(([name, text]) => `- **${name}.** ${text}`).join('\n')
const mdHead = (title, description, path) =>
  `# ${title}\n\n${description}\n\nWeb page: ${SITE_URL}${path}\nAll pages for agents: ${SITE_URL}llms.txt\n\n`
const mdState = ([state, note]) => `${STATE[state][2]}: ${note}`.replace(/\|/g, '\\|').replace(/^(.+): \1$/, '$1')
const mdTable = (columns) =>
  `| Feature | ${columns.map((c) => c.name).join(' | ')} |\n| :-- | ${columns.map(() => ':--').join(' | ')} |\n${FEATURES.map(([key, , label]) => `| ${label} | ${columns.map((c) => mdState(c.values[key])).join(' | ')} |`).join('\n')}`
const mcpMarkdown = () =>
  `${home.mcp.setup}\n\n${MCP_CLIENTS.map(([, name, how, code]) => `**${name}.** ${how}:\n\n\`\`\`\n${code}\n\`\`\``).join('\n\n')}`

const facts = () => `- Install: ${INSTALL_URL}
- Price: free, including at work. License: MIT (open source). Source: ${REPO_URL}
- Current version: ${VERSION}${released[0] ? `, released ${released[0].date}` : ''}. Changes: ${mdLink('changelog/')}
- Browsers: Chrome, Edge, Brave, Arc, Dia, Opera, Vivaldi and other Chromium browsers.
- Privacy: no server, no account, no analytics. It talks only to GitHub, and to your own assistant if you connect one.
- A GitHub token is optional. It is needed to see your pull request list, read comments, post notes, approve and merge.
- Not affiliated with GitHub. Made by ${AUTHOR.name} (${AUTHOR.url}).`

const homeMarkdown = () => `${mdHead('PR Sift', home.description, '')}${home.hero.lead}

${facts()}

${home.features.map((f) => `## ${f.title}\n\n${f.lead}\n\n${f.more.map((text) => `- ${text}`).join('\n')}`).join('\n\n')}

## ${home.themes.title}

${home.themes.lead} ${home.themes.looks.map(([, name]) => name).join(', ')}.

## ${home.mcp.title} (beta)

${home.mcp.lead}

${mdPoints(home.mcp.points)}

${mcpMarkdown()}

## ${home.small.title}

${mdPoints(home.small.items)}

## Questions

${mdFaq(home.faq)}
`
const newsMarkdown = () =>
  `${mdHead('What’s new in PR Sift', 'The newest things in PR Sift and where to find each one.', 'whats-new/')}${STORIES.map((s) => `## ${s.version}: ${s.title}\n\nReleased ${dateOf(s.version)}.\n\n${s.scenes.map((c) => `- **${c.title}.** ${c.text} Where to find it: ${c.where}.`).join('\n')}`).join('\n\n')}\n\nEvery version: ${mdLink('changelog/')}\n`
const guideMarkdown = (g) =>
  `${mdHead(g.title, g.description, `guides/${g.slug}/`)}${g.sections.map(([, h, p], i) => `${i + 1}. **${h}.** ${p}`).join('\n')}\n${g.setup ? `\n## Commands\n\n${mcpMarkdown()}\n` : ''}`
const compareMarkdown = (
  c,
) => `${mdHead(c.title, c.description, `compare/${c.slug}/`)}Checked ${c.checked ?? CHECKED}, from official pages. "Not listed" means nothing was found there, not that it is missing.

${mdTable([prSift, c])}

## Choose PR Sift if

${c.choosePrSift.map((t) => `- ${t}`).join('\n')}

## Choose ${c.name} if

${c.chooseThem.map((t) => `- ${t}`).join('\n')}

## Questions

${mdFaq(c.faq)}

Sources: ${c.sources.join(', ')}
`

const markdown = {
  '': homeMarkdown(),
  'privacy/': readFileSync(fileURLToPath(new URL('../../../PRIVACY.md', import.meta.url)), 'utf8'),
  'whats-new/': newsMarkdown(),
  'changelog/': changelogMarkdown(),
  'guides/': `${mdHead('Guides', 'Short, practical guides for reviewing large GitHub pull requests.', 'guides/')}${guides.map((g) => `- [${g.title}](${mdLink(`guides/${g.slug}/`)}): ${g.description}`).join('\n')}\n`,
  'compare/': `${mdHead('Compare PR Sift', 'PR Sift next to GitHub and other pull request extensions, feature by feature, from their official pages.', 'compare/')}${mdTable([prSift, ...compare])}\n\n${compare.map((c) => `- [PR Sift vs ${c.name}](${mdLink(`compare/${c.slug}/`)}): ${c.summary}`).join('\n')}\n`,
}
for (const g of guides) markdown[`guides/${g.slug}/`] = guideMarkdown(g)
for (const c of compare) markdown[`compare/${c.slug}/`] = compareMarkdown(c)

const pages = {
  'index.html': homePage(),
  'brand/index.html': brandPage(),
  'privacy/index.html': privacyPage(),
  'whats-new/index.html': whatsNewPage(),
  'changelog/index.html': changelogPage(),
  'guides/index.html': listPage({
    path: 'guides/',
    kicker: '',
    title: 'Guides',
    description: 'Short, practical guides for reviewing large GitHub pull requests.',
    items: guides.map((g) => [`guides/${g.slug}/`, g.title, g.description, g.icon]),
  }),
  'compare/index.html': listPage({
    path: 'compare/',
    kicker: '',
    title: 'Compare PR Sift',
    description: 'PR Sift next to GitHub and other pull request extensions, feature by feature, from their official pages.',
    before: `<div class="mt-10">${matrix()}</div>`,
    items: compare.map((c) => [`compare/${c.slug}/`, `PR Sift vs ${c.name}`, c.summary, c.avatar]),
  }),
}
for (const g of guides) pages[`guides/${g.slug}/index.html`] = guidePage(g)
for (const c of compare) pages[`compare/${c.slug}/index.html`] = comparePage(c)

rmSync(here('pages'), { recursive: true, force: true })
for (const [file, html] of Object.entries(pages)) {
  const target = here(`pages/${file}`)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, html)
}
writeFileSync(
  here('pages/404.html'),
  layout({
    path: '404.html',
    title: 'Page not found | PR Sift',
    description: 'This page does not exist.',
    body: `<div class="mx-auto max-w-xl px-6 pt-48 pb-40 text-center"><h1 class="text-4xl font-semibold">Page not found</h1><p class="mt-4 text-muted">The page moved or never existed.</p><div class="mt-8">${button(link(), 'Go home')}</div></div>`,
  }),
)
cpSync(here('src'), here('pages/src'), { recursive: true })

rmSync(here('public'), { recursive: true, force: true })
mkdirSync(here('public/brand'), { recursive: true })
mkdirSync(here('public/changelog'), { recursive: true })
for (const name of ['films', 'stills', 'og.png']) cpSync(here(`../../media/${name}`), here(`public/media/${name}`), { recursive: true })
if (HAS_DEMO) buildDemo({ dist: EXTENSION_DIST, pages: here('pages'), assets: here('public'), version: VERSION })
cpSync(here('assets/brands/dia-favicon.svg'), here('public/brand/dia.svg'))
writeFileSync(here('public/favicon.svg'), logoFile('#000000', '#ffffff'))
cpSync(here('assets/icons'), here('public'), { recursive: true })
writeFileSync(
  here('public/site.webmanifest'),
  JSON.stringify(
    {
      name: 'PR Sift',
      short_name: 'PR Sift',
      icons: [
        { src: link('icon-192.png'), sizes: '192x192', type: 'image/png' },
        { src: link('icon-512.png'), sizes: '512x512', type: 'image/png' },
      ],
      theme_color: '#000000',
      background_color: '#000000',
      display: 'browser',
    },
    null,
    2,
  ),
)
writeFileSync(here('public/brand/pr-sift-logo.svg'), logoFile('#000000', '#ffffff'))
writeFileSync(here('public/brand/pr-sift-logo-light.svg'), logoFile('#ffffff', '#000000'))
writeFileSync(here('public/changelog/feed.xml'), changelogFeed())
for (const [path, text] of Object.entries(markdown)) {
  const target = here(`public/${mdPath(path)}`)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, text)
}

// Only the changelog knows its real date. A date that changes on every build teaches crawlers to ignore it.
const lastmod = (file) =>
  ['changelog/index.html', 'whats-new/index.html'].includes(file) && released[0] ? `<lastmod>${released[0].date}</lastmod>` : ''
writeFileSync(
  here('public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(pages)
    .map((f) => `  <url><loc>${SITE_URL}${f.replace(/index\.html$/, '')}</loc>${lastmod(f)}</url>`)
    .join('\n')}\n</urlset>\n`,
)
writeFileSync(here('public/robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`)
writeFileSync(
  here('public/llms.txt'),
  `# PR Sift

> ${home.description}

PR Sift opens a review workspace on top of a pull request's "Files changed" tab on github.com. Every page below is plain Markdown.

${facts()}

## Product

- [Overview](${mdLink('')}): what it does, setup for AI assistants, and common questions
- [What’s new](${mdLink('whats-new/')}): the newest features and where to find them
- [Changelog](${mdLink('changelog/')}): every release, newest first. Atom feed: ${SITE_URL}changelog/feed.xml
- [Privacy](${mdLink('privacy/')}): what it stores and what it never sends

## Guides

${guides.map((g) => `- [${g.title}](${mdLink(`guides/${g.slug}/`)}): ${g.description}`).join('\n')}

## Comparisons

- [All tools side by side](${mdLink('compare/')}): one table, from official pages
${compare.map((c) => `- [PR Sift vs ${c.name}](${mdLink(`compare/${c.slug}/`)}): ${c.summary}`).join('\n')}

## Optional

- [Everything in one file](${SITE_URL}llms-full.txt)
- [Source code](${REPO_URL})
`,
)
writeFileSync(
  here('public/llms-full.txt'),
  Object.entries(markdown)
    .filter(([path]) => path !== 'changelog/' && path !== 'guides/' && path !== 'whats-new/')
    .map(([, text]) => text.trim())
    .join('\n\n---\n\n') + '\n',
)
console.log(`${Object.keys(pages).length + 1} pages written`)
