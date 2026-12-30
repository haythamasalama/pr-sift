import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CHECKED, FEATURES, compare, prSift } from './compare.mjs'
import { hideVisual, mergeVisual, notesVisual, pushVisual, themesVisual, windowBox } from './core-visuals.mjs'
import { DEMO_URL, buildDemo } from './demo.mjs'
import { featureVisual } from './feature-cards.mjs'
import { AUTHOR, INSTALL_URL, LAST_STORE_RATING, REPO_URL, SITE_URL, SIBLING_APPS, brand, guides, home, storeLink } from './content.mjs'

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
  secondary: 'bg-well text-ink hover:bg-well-hover',
}

const button = (href, text, variant = 'primary', size = 'md') =>
  `<a href="${href}" class="inline-flex items-center gap-2 font-medium transition-colors ${size === 'lg' ? 'h-12 rounded-lg px-6 text-base' : 'rounded-md px-4 py-2.5 text-[15px]'} ${BUTTON[variant]}">${text}</a>`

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

// Each image and video exists in a light and a -dark version; only the one for the current theme is displayed, so only it loads.
const THEMED = [
  ['', 'block dark:hidden'],
  ['-dark', 'hidden dark:block'],
]

const shot = (name, alt) =>
  THEMED.map(
    ([suffix, display]) =>
      `<img src="${media(`screenshots/${name}${suffix}.webp`)}" alt="${esc(alt)}" width="3200" height="2120" class="${display} h-auto w-full rounded-lg border border-line" loading="lazy" decoding="async" />`,
  ).join('')

const video = (name, label, attrs = '') =>
  `<figure class="overflow-hidden rounded-lg border border-line bg-raised">${THEMED.map(
    ([suffix, display]) =>
      `<video class="${display} aspect-[16/10] h-auto w-full bg-raised" data-autoplay data-suffix="${suffix}" muted loop playsinline preload="none" width="1600" height="1000" poster="${media(`videos/${name}${suffix}.jpg`)}" aria-label="${esc(label)}" ${attrs}><source src="${media(`videos/${name}${suffix}.mp4`)}" type="video/mp4" /></video>`,
  ).join('')}</figure>`

const iconBox = (name, cls = 'size-9') =>
  `<span class="flex ${cls} shrink-0 items-center justify-center rounded-md border border-line bg-paper">${icon(name, 'size-[18px]')}</span>`

// A trailing icon stays on the line of the last word.
const h2 = (text, cls = '', trail = '') => {
  const cut = trail ? text.lastIndexOf(' ') + 1 : text.length
  const end = trail ? `<span class="whitespace-nowrap">${esc(text.slice(cut))}${trail}</span>` : ''
  return `<h2 class="text-3xl font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.1] ${cls}">${esc(text.slice(0, cut))}${end}</h2>`
}
const lead = (text, cls = '') => `<p class="mt-4 max-w-2xl text-lg leading-relaxed text-muted ${cls}">${esc(text)}</p>`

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
  ['Features', '#hide'],
  ['Ask your AI', '#mcp'],
  ['Guides', 'guides/'],
  ['Compare', 'compare/'],
  ['Changelog', 'changelog/'],
]

const navHref = (href) => (href.startsWith('#') ? link() + href : link(href))

const header = () => `<header class="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-xl">
    <nav class="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6" aria-label="Main">
      <a href="${link()}" class="flex shrink-0 items-center gap-2 font-semibold tracking-tight whitespace-nowrap">${logo()}PR Sift</a>
      <div class="hidden items-center gap-6 text-sm text-muted md:flex">
        ${NAV.map(([label, href]) => `<a href="${navHref(href)}" class="whitespace-nowrap hover:text-ink">${label}</a>`).join('')}
      </div>
      <span class="flex-1"></span>
      <a href="${REPO_URL}" aria-label="PR Sift on GitHub" title="PR Sift on GitHub" class="hidden size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink sm:inline-flex">${icon('github', 'size-4')}</a>
      <button type="button" data-theme-toggle aria-label="Switch between light and dark" title="Switch between light and dark" class="-ms-4 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink">${icon('moon', 'size-4 dark:hidden')}${icon('sun', 'hidden size-4 dark:block')}</button>
      <a href="${storeLink('header')}" class="inline-flex h-8 shrink-0 items-center gap-2 rounded-md bg-ink px-3 text-sm font-medium text-paper hover:opacity-85">${brandIcon('googlechrome', 'size-4')}<span class="hidden sm:inline">${esc(home.hero.cta)}</span><span class="sm:hidden">Install</span></a>
      <details data-menu class="relative md:hidden">
        <summary aria-label="Menu" class="flex size-8 cursor-pointer list-none items-center justify-center rounded-md border border-line text-muted hover:text-ink [&::-webkit-details-marker]:hidden">${icon('menu', 'size-4')}</summary>
        <div class="absolute right-0 top-full mt-2 flex w-48 flex-col rounded-lg border border-line bg-paper p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-8px_rgb(0_0_0/0.18)]">
          ${NAV.map(([label, href]) => `<a href="${navHref(href)}" class="rounded-md px-3 py-2 text-sm hover:bg-raised">${label}</a>`).join('')}
        </div>
      </details>
    </nav>
  </header>`

const themePicker = () => `<div role="group" aria-label="Theme" class="inline-flex items-center gap-0.5 rounded-full bg-raised p-[3px]">
          ${[
            ['system', 'monitor', 'System'],
            ['light', 'sun', 'Light'],
            ['dark', 'moon', 'Dark'],
          ]
            .map(
              ([mode, ic, label]) =>
                `<button type="button" data-theme-mode="${mode}" aria-pressed="false" aria-label="${label} theme" title="${label}" class="flex h-[26px] w-[30px] items-center justify-center rounded-full text-muted transition-colors hover:text-ink">${icon(ic, 'size-[15px]')}</button>`,
            )
            .join('')}
        </div>`

const appLogo = (slug) =>
  readFileSync(here(`assets/apps/${slug}.svg`), 'utf8').replace('<svg ', '<svg class="size-9 shrink-0" aria-hidden="true" ')

const appName = (app) => (app.logo === 'easyshoot' ? 'Easy<span class="text-[#1a63d6] dark:text-[#8cc4ff]">Shoot</span>' : esc(app.name))

const SIGNATURE = readFileSync(here('assets/haythamasalama-signature.svg'), 'utf8').replace('<svg ', '<svg class="h-[22px] w-11" ')

function footer() {
  const column = (title, items, extra = '') =>
    `<div><p class="text-sm font-medium">${title}</p><ul class="mt-4 flex flex-col gap-2.5 text-sm text-muted">${items.map(([label, href]) => `<li><a href="${href}" class="hover:text-ink">${esc(label)}</a></li>`).join('')}</ul>${extra}</div>`
  const legal = 'px-3 leading-none text-ink/80 hover:text-ink'
  return `<footer class="border-t border-line">
    <div class="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(4,1fr)]">
      <div class="col-span-2 md:col-span-1">
        <a href="${link()}" class="flex items-center gap-2 font-semibold">${logo('size-6')}PR Sift</a>
        <p class="mt-4 max-w-56 text-sm leading-relaxed text-muted">Review large GitHub pull requests without the noise.</p>
        <a href="${link('changelog/')}" class="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 font-mono text-xs text-muted hover:border-ink hover:text-ink" title="What’s new">v${VERSION}</a>
      </div>
      ${column('Product', [
        ['Hide the noise', link() + '#hide'],
        ['New pushes', link() + '#push'],
        ['Pull request list', link() + '#list'],
        ['Themes', link() + '#themes'],
        ['Merge without AI', link() + '#merge'],
        ['Ask your AI (MCP)', link() + '#mcp'],
        ['Private notes', link() + '#ai'],
        ['Changelog', link('changelog/')],
      ])}
      ${column(
        'Guides',
        guides.map((g) => [g.short, link(`guides/${g.slug}/`)]),
      )}
      ${column('Compare', [...compare.map((c) => [`vs ${c.name}`, link(`compare/${c.slug}/`)]), ['All tools', link('compare/')]])}
      ${column(
        'Resources',
        [
          ['GitHub', REPO_URL],
          ['Report a bug', `${REPO_URL}/issues/new/choose`],
          ['Brand', link('brand/')],
          ['Sitemap', link('sitemap.xml')],
        ],
        `<div class="mt-6">${themePicker()}</div>`,
      )}
    </div>
    <div class="mx-auto max-w-6xl px-4 sm:px-6">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line py-6">
        <p class="w-full text-sm text-muted sm:w-auto">Sibling apps</p>
        <ul class="flex flex-wrap items-center gap-x-8 gap-y-2">
          ${SIBLING_APPS.map((app) => `<li><a href="${app.url}" class="group flex items-center gap-3 py-2">${appLogo(app.logo)}<span class="flex flex-col"><span class="leading-tight font-semibold tracking-tight underline-offset-4 group-hover:underline">${appName(app)}</span><span class="text-xs text-muted">${esc(app.about)}</span></span></a></li>`).join('')}
        </ul>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-line py-6 text-sm">
        <p class="text-muted">Copyright © ${YEAR} ${AUTHOR.name}. MIT license.</p>
        <nav aria-label="Legal" class="-ml-3 flex items-center">
          <a href="${link('privacy/')}" class="${legal}">Privacy Policy</a>
          <a href="${REPO_URL}/blob/main/LICENSE" class="border-l border-line ${legal}">License</a>
          <a href="${AUTHOR.x}" aria-label="${AUTHOR.name} on X" title="X" class="ml-2 flex size-8 items-center justify-center rounded-full bg-raised text-ink/80 hover:text-ink">${brandIcon('x', 'size-3.5')}</a>
          <a href="${AUTHOR.url}" rel="author" aria-label="${AUTHOR.name}" title="${AUTHOR.name}" class="signature ml-4">${SIGNATURE}</a>
        </nav>
      </div>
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
    <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#171716" media="(prefers-color-scheme: dark)" />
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
  <body class="bg-paper font-sans text-ink antialiased">
    ${header()}
    <main>${body}</main>
    ${footer()}
  </body>
</html>
`
}

const bands = (sections) =>
  sections
    .map(
      ([id, inner], i) =>
        `<section ${id ? `id="${id}"` : ''} class="${i % 2 ? 'bg-raised' : ''}"><div class="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">${inner}</div></section>`,
    )
    .join('\n')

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
  screenshot: ['review', 'merge', 'comments', 'filters', 'notes', 'ai-export', 'split'].map(
    (n) => SITE_URL + `media/screenshots/${n}.webp`,
  ),
  featureList: [...Object.values(home.core).map((c) => c.title), home.mcp.title, ...home.features.map((f) => f.title)],
  author: { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url },
}

const ctaBlock = () => `<section class="border-t border-line">
      <div class="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex min-w-0 items-center gap-5">${logo('size-12 shrink-0')}<h2 class="max-w-xl text-3xl font-semibold tracking-tight text-balance">Make your next big review the easy one.</h2></div>
        <div class="flex shrink-0 flex-col items-start gap-3">
          <div class="flex flex-wrap gap-3">
            ${installButton('footer')}
            ${githubButton()}
          </div>
          ${rating()}
        </div>
      </div>
    </section>`

const STATE = {
  yes: ['check', 'text-add', 'Yes'],
  partial: ['circle-dot', 'text-attention', 'Partly'],
  no: ['x', 'text-del', 'No'],
  unknown: ['minus', 'text-muted', 'Not listed'],
}
const stateIcon = ([state, note], cls = 'size-4') =>
  `<span class="inline-flex ${STATE[state][1]}" title="${esc(note)}">${icon(STATE[state][0], cls)}<span class="sr-only">${esc(STATE[state][2])}: ${esc(note)}</span></span>`
const score = (values) => FEATURES.reduce((sum, [key]) => sum + (values[key][0] === 'yes' ? 1 : values[key][0] === 'partial' ? 0.5 : 0), 0)

function matrix() {
  const columns = [{ name: 'PR Sift', avatar: null, slug: null, values: prSift.values }, ...compare]
  return `<div class="relative overflow-x-auto rounded-lg border border-line">
    <table class="w-full min-w-[720px] text-left text-sm">
      <thead class="bg-raised"><tr><th class="px-4 py-3 font-medium">Feature</th>${columns
        .map(
          (c) =>
            `<th class="px-3 py-3 text-center font-medium"><span class="flex flex-col items-center gap-1.5">${c.avatar ? iconBox(c.avatar, 'size-8') : logo('size-8')}${c.slug ? `<a href="${link(`compare/${c.slug}/`)}" class="hover:underline">${esc(c.name)}</a>` : esc(c.name)}</span></th>`,
        )
        .join('')}</tr></thead>
      <tbody class="divide-y divide-line">
        ${FEATURES.map(([key, ic, label]) => `<tr><th scope="row" class="px-4 py-2.5 font-normal"><span class="flex items-center gap-2.5">${icon(ic, 'size-4 text-muted')}${esc(label)}</span></th>${columns.map((c) => `<td class="px-3 py-2.5 text-center">${stateIcon(c.values[key])}</td>`).join('')}</tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>
  <p class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">${Object.values(STATE)
    .map(
      ([ic, cls, label]) =>
        `<span class="inline-flex items-center gap-1.5"><span class="${cls}">${icon(ic, 'size-4')}</span>${label}</span>`,
    )
    .join(
      '',
    )}<span>From official pages, checked ${[...new Set([CHECKED, ...compare.map((c) => c.checked).filter(Boolean)])].join(' and ')}.</span></p>`
}

const liveDemo = (live) => `<div id="try" class="mt-14 scroll-mt-24">
        <div data-live-demo class="overflow-hidden rounded-xl border border-line bg-raised shadow-[0_40px_80px_-40px_rgb(0_0_0/0.25)]">
          <div class="flex items-center gap-3 border-b border-line px-4 py-2.5">
            <span class="flex gap-1.5" aria-hidden="true"><span class="size-[11px] rounded-full bg-[#ff5f57]"></span><span class="size-[11px] rounded-full bg-[#febc2e]"></span><span class="size-[11px] rounded-full bg-[#28c840]"></span></span>
            <a href="${REPO_URL}" target="_blank" rel="noopener" class="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md bg-paper px-3 py-1 font-mono text-xs text-muted hover:text-ink">${icon('lock', 'size-3 shrink-0')}<span class="truncate">${REPO_URL.replace('https://', '')}</span></a>
            <a href="${DEMO_URL}" class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted hover:bg-paper hover:text-ink">${icon('maximize-2', 'size-3.5')}${esc(live.full)}</a>
          </div>
          <div class="relative h-[70vh] max-h-[760px] min-h-[520px]" data-live-frame data-src="${DEMO_URL}">
            <noscript>${THEMED.map(([suffix, display]) => `<img src="${media(`videos/review${suffix}.jpg`)}" alt="A 39-file pull request reviewed in PR Sift" class="${display} absolute inset-0 size-full object-cover object-top" decoding="async" />`).join('')}</noscript>
          </div>
        </div>
      </div>`

const MCP_TONES = { del: 'bg-del-bg text-del', attention: 'bg-attention-bg text-attention', muted: 'bg-raised text-muted' }

const mcpReview = ({ title, viewed, total, reason, files, diff }) => `<div class="flex min-w-0 flex-col text-sm">
            <div class="flex items-center gap-3 border-b border-line px-5 py-3">
              ${logo('size-5 shrink-0')}<p class="min-w-0 flex-1 truncate font-medium">${esc(title)}</p>
              <p class="shrink-0 text-muted tabular-nums"><span class="font-medium text-ink">${viewed.toLocaleString('en')}</span>/${total.toLocaleString('en')}</p>
            </div>
            <div class="h-0.5 bg-line"><div class="h-full bg-add" style="width:${((viewed / total) * 100).toFixed(1)}%"></div></div>
            <p class="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-line bg-raised px-5 py-2.5">${icon('check-check', 'size-4 shrink-0 text-add')}<span class="font-medium">${viewed.toLocaleString('en')} files marked viewed</span><span class="text-muted">${esc(reason)}</span></p>
            <p class="px-5 pt-4 pb-1.5 text-[13px] font-medium text-muted">${total - viewed} files left</p>
            <ul class="pb-3">
              ${files
                .map((f) => {
                  const at = f.path.lastIndexOf('/') + 1
                  return `<li class="flex items-center gap-3 px-5 py-1.5"><span class="min-w-0 flex-1 truncate font-mono text-[13px]"><span class="hidden text-muted sm:inline lg:hidden xl:inline">${esc(f.path.slice(0, at))}</span>${esc(f.path.slice(at))}</span>${f.tag ? `<span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${MCP_TONES[f.tone]}">${esc(f.tag)}</span>` : ''}<span class="w-16 shrink-0 text-right font-mono text-xs"><span class="text-add">+${f.add}</span> <span class="text-del">−${f.del}</span></span></li>`
                })
                .join('\n              ')}
            </ul>
            <div class="mt-auto border-t border-line font-mono text-[13px] leading-6">
              <p class="truncate border-b border-line bg-raised px-5 py-1.5 text-muted">${esc(diff.file)}</p>
              <p class="flex bg-del-bg px-5"><span class="w-8 shrink-0 text-muted">${diff.line}</span><span class="w-4 shrink-0 text-del">−</span><span class="min-w-0 truncate">${esc(diff.removed)}</span></p>
              <p class="flex bg-add-bg px-5"><span class="w-8 shrink-0 text-muted">${diff.line}</span><span class="w-4 shrink-0 text-add">+</span><span class="min-w-0 truncate">${esc(diff.added)}</span></p>
            </div>
          </div>`

const mcpTabs = () => `<div role="group" aria-label="Your assistant" class="flex flex-wrap gap-2">
          ${MCP_CLIENTS.map(([slug, name], i) => `<button type="button" data-mcp-tab="${i}" aria-pressed="${i === 0}" class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">${brandIcon(slug, 'size-[18px]')}${esc(name)}</button>`).join('\n          ')}
        </div>`

const mcpCommands = (setup) =>
  MCP_CLIENTS.map(
    ([, , how, code], i) => `<div data-mcp-pane="${i}"${i ? ' hidden' : ''}>
              <p class="text-sm text-muted">${esc(setup)} ${esc(how)}:</p>
              <div class="mt-2.5 flex items-start gap-2 rounded-md border border-line bg-paper py-1.5 pr-1.5 pl-3.5">
                <pre class="min-w-0 flex-1 py-1 font-mono text-[13px] leading-5 break-all whitespace-pre-wrap">${esc(code)}</pre>
                <button type="button" data-mcp-copy aria-label="Copy" title="Copy" class="group flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-muted hover:bg-raised hover:text-ink">${icon('copy', 'size-4 group-data-done:hidden')}${icon('check', 'hidden size-4 text-add group-data-done:block')}</button>
              </div>
            </div>`,
  ).join('\n            ')

const mcpSetup = (setup) =>
  `<div data-mcp>${mcpTabs()}<div class="mt-4 rounded-lg border border-line bg-raised px-5 py-4">${mcpCommands(setup)}</div></div>`

const mcpDemo = ({ chat, review, setup }) => `<div data-mcp class="dark mt-8 text-ink">
        <div role="group" aria-label="Your assistant" class="flex flex-wrap gap-2">
          ${MCP_CLIENTS.map(([slug, name], i) => `<button type="button" data-mcp-tab="${i}" aria-pressed="${i === 0}" class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:text-ink aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-black">${brandIcon(slug, 'size-[18px]')}${esc(name)}</button>`).join('\n          ')}
          <span class="inline-flex items-center gap-2 rounded-md border border-dashed border-on-field/40 px-3.5 py-2 text-sm text-on-field">${icon('plug', 'size-4')}Any MCP client</span>
        </div>
        <div class="mt-4 overflow-hidden rounded-xl border border-line bg-paper">
          <div class="grid lg:grid-cols-2">
            <div class="flex min-w-0 flex-col border-b border-line lg:border-r lg:border-b-0">
              ${MCP_CLIENTS.map(([slug, name], i) => `<p data-mcp-pane="${i}"${i ? ' hidden' : ''} class="border-b border-line px-5 py-3 text-sm font-medium"><span class="flex items-center gap-2">${brandIcon(slug, 'size-5')}${esc(name)}</span></p>`).join('\n              ')}
              <ol class="flex flex-1 flex-col justify-center gap-6 p-5 sm:p-6">
                ${chat
                  .map(
                    ({ ask, answer }) => `<li class="flex flex-col gap-3">
                  <p class="max-w-[85%] self-end rounded-lg bg-raised px-3.5 py-2">${esc(ask)}</p>
                  <p class="max-w-[90%] leading-relaxed text-muted">${esc(answer)}</p>
                </li>`,
                  )
                  .join('\n                ')}
              </ol>
            </div>
            ${mcpReview(review)}
          </div>
          <div class="border-t border-line bg-raised px-5 py-4">
            ${mcpCommands(setup)}
          </div>
        </div>
      </div>`

function homePage() {
  const h = home
  // One coloured field per core feature, the same colours as the store and Product Hunt images.
  const TONES = {
    hide: ['bg-field-hide', 'text-on-field', 'text-on-field-soft'],
    push: ['bg-field-push', 'text-on-field', 'text-on-field-soft'],
    list: ['bg-field-list', 'text-on-field', 'text-on-field-soft'],
    themes: ['bg-field-themes', 'text-on-field', 'text-on-field-soft'],
    merge: ['bg-field-merge', 'text-white', 'text-white/85'],
    notes: ['bg-field-notes', 'text-on-field', 'text-on-field-soft'],
  }
  const coreText = (id, wide = false) => {
    const { title, lead: text, points } = h.core[id]
    const [, strong, soft] = TONES[id]
    return `<div class="${wide && points.length ? 'grid gap-x-12 gap-y-5 lg:grid-cols-2 lg:items-end' : ''}">
          <div><h2 class="text-3xl font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.1] ${strong}">${esc(title)}</h2>
          <p class="mt-4 max-w-xl text-lg leading-relaxed ${soft}">${esc(text)}</p></div>
          ${points.length ? `<ul class="flex flex-col gap-3 ${wide ? '' : 'mt-6'}">${points.map(([ic, a, b]) => `<li class="flex gap-3 ${soft}">${icon(ic, `mt-0.5 size-[18px] shrink-0 ${strong}`)}<span><strong class="font-medium ${strong}">${esc(a)}</strong> ${esc(b)}</span></li>`).join('')}</ul>` : ''}
        </div>`
  }
  const field = (id, anchor, inner) =>
    `<section id="${anchor}" class="scroll-mt-20 rounded-2xl p-5 sm:p-9 lg:p-12 ${TONES[id][0]}">${inner}</section>`
  const stacked = (id, visual) => field(id, id, `${coreText(id, true)}<div class="mt-8 lg:mt-10">${visual}</div>`)
  const beside = (id, visual, anchor = id, flip = false) =>
    field(
      id,
      anchor,
      `<div class="grid items-center gap-8 lg:grid-cols-2 lg:gap-12"><div class="min-w-0 ${flip ? 'lg:order-2' : ''}">${coreText(id)}</div><div class="min-w-0">${visual}</div></div>`,
    )
  // Dark in both themes, like the other panels.
  const listVisual = windowBox(
    '',
    `<video class="block aspect-[16/10] h-auto w-full" data-autoplay muted loop playsinline preload="none" width="1920" height="1200" poster="${media('videos/pull-list.jpg')}" aria-label="${esc(h.core.list.video)}"><source src="${media('videos/pull-list.mp4')}" type="video/mp4" /></video>`,
  )
  const FEATURE_SPAN = { views: 'md:col-span-2' }
  const featureCard = (f) => `
        <article class="row-span-2 grid min-w-0 grid-cols-1 grid-rows-subgrid gap-0 overflow-hidden rounded-xl bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-20px_rgb(0_0_0/0.18)] ${FEATURE_SPAN[f.id] ?? ''}">
          <div class="flex min-h-[260px] items-center justify-center p-6 pb-2 sm:p-8 sm:pb-2">${featureVisual(f.id, icon)}</div>
          <div class="p-5 sm:px-6 sm:pb-6">
            <h3 class="flex items-center gap-2.5 text-[17px] font-semibold">${icon(f.icon, 'size-[18px] shrink-0')}${esc(f.title)}</h3>
            <p class="mt-1.5 leading-relaxed text-muted">${esc(f.text)}</p>
          </div>
        </article>`
  const features = [
    'features',
    `<div class="flex flex-col items-start gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-2xl">${h2(h.featuresIntro.title)}${lead(h.featuresIntro.lead)}</div>
      </div>
      <div class="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        ${h.features.map(featureCard).join('')}
      </div>`,
  ]

  const mcp = `<section id="mcp" class="scroll-mt-20 rounded-2xl bg-field-mcp p-5 text-on-field sm:p-9 lg:p-12">
        <h2 class="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.1]">${esc(h.mcp.title)}</h2>
        <p class="mt-4 max-w-2xl text-lg leading-relaxed text-on-field-soft">${esc(h.mcp.lead)} <span class="whitespace-nowrap">In beta.</span></p>
        ${mcpDemo(h.mcp)}
        <ul class="mt-9 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          ${h.mcp.points.map(([ic, title, text]) => `<li class="flex gap-3">${icon(ic, 'mt-0.5 size-[18px] shrink-0')}<span><span class="block font-medium">${esc(title)}</span><span class="text-on-field-soft">${esc(text)}</span></span></li>`).join('\n          ')}
        </ul>
      </section>`
  const core = `<div class="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-20 sm:px-6 lg:pb-24">
      ${stacked('hide', hideVisual(icon))}
      ${beside('push', pushVisual(icon))}
      ${stacked('list', listVisual)}
      ${stacked('themes', themesVisual(icon))}
      ${beside('merge', mergeVisual(icon), 'merge', true)}
      ${mcp}
      ${beside('notes', notesVisual(icon), 'ai')}
    </div>`

  const sections = [
    [
      'pain',
      `<div class="max-w-3xl">${iconBox('messages-square')}${h2(h.pain.title, 'mt-5')}${lead(h.pain.lead)}</div>
      <ul class="mt-10 grid gap-4 md:grid-cols-3">
        ${h.pain.issues
          .map(
            ([ic, title, text, url, fix]) => `<li class="flex flex-col rounded-xl bg-raised p-6">
          ${icon(ic, 'size-5')}
          <h3 class="mt-4 font-medium">${esc(title)}</h3>
          <p class="mt-1.5 text-muted">${esc(text)}</p>
          <p class="mt-4 flex gap-2 border-t border-line pt-4 text-sm">${icon('check', 'mt-0.5 size-4 shrink-0 text-add')}${esc(fix)}</p>
          <a href="${url}" class="mt-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink" rel="noopener">${icon('github', 'size-4')}Discussion #${url.split('/').pop()}${icon('arrow-up-right', 'size-3.5')}</a>
        </li>`,
          )
          .join('\n        ')}
      </ul>`,
    ],
    features,
    [
      'source-code',
      `<div class="grid gap-12 lg:grid-cols-12">
        <div class="lg:col-span-5">
          ${iconBox('github')}${h2(h.openSource.title, 'mt-5')}${lead(h.openSource.text)}
          <p class="mt-8 flex gap-3">${icon('shield-check', 'mt-0.5 size-5 shrink-0')}<span><span class="block font-medium">${esc(h.privacy.title)}</span><span class="text-muted">${esc(h.privacy.text)}</span></span></p>
        </div>
        <ul class="grid gap-px self-start overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:col-span-7">
          ${h.openSource.links.map(([ic, label, href]) => `<li><a href="${link(href)}" class="flex items-center gap-3 bg-paper p-5 hover:bg-raised">${icon(ic, 'size-5')}<span class="font-medium">${esc(label)}</span>${icon('arrow-up-right', 'ms-auto size-4 text-muted')}</a></li>`).join('\n          ')}
        </ul>
      </div>`,
    ],
    [
      'compare',
      `${h2('PR Sift and the tools you know')}${lead('Feature by feature, from each tool’s official pages.')}<div class="mt-10">${matrix()}</div>`,
    ],
    [
      'faq',
      `<div class="grid gap-10 lg:grid-cols-12">
        ${h2('Questions', 'lg:col-span-4')}
        <div class="divide-y divide-line border-y border-line lg:col-span-8">
          ${h.faq.map(([q, a]) => `<details class="group py-5"><summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">${esc(q)}<span class="text-muted transition-transform group-open:rotate-45">${icon('plus', 'size-5')}</span></summary><p class="mt-3 max-w-prose leading-relaxed text-muted">${esc(a)}</p></details>`).join('\n          ')}
        </div>
      </div>`,
    ],
  ]

  const body = `<div data-home>
    <section class="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 lg:pt-20 lg:pb-24">
      <div class="@container mx-auto flex max-w-3xl flex-col items-center text-center">
        <a href="${h.hero.news[1]}" class="inline-flex items-center gap-2 rounded-full border border-line py-1 ps-1 pe-3 text-sm hover:bg-raised"><span class="rounded-full bg-ink px-2 py-0.5 font-mono text-xs font-medium text-paper">v${VERSION}</span>${esc(h.hero.news[0])}${icon('chevron-right', 'size-3.5 text-muted')}</a>
        <h1 class="hero-diff mt-7 font-mono leading-[1.25] font-medium tracking-tight whitespace-nowrap">
          <span class="flex gap-3 rounded-t-md bg-del-bg px-3 py-2"><span class="select-none text-del" aria-hidden="true">−</span><span>Scroll 214 changed files.</span></span>
          <span class="flex gap-3 rounded-b-md bg-add-bg px-3 py-2"><span class="select-none text-add" aria-hidden="true">+</span><span>Review the 12 that matter.</span></span>
        </h1>
        <p class="mt-7 max-w-xl text-lg leading-relaxed text-muted">${esc(h.hero.lead)}</p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          ${installButton('hero')}
          ${githubButton()}
        </div>
        <div class="mt-4">${rating()}</div>
        <div class="mt-10">${browsers('justify-center')}</div>
      </div>
      ${HAS_DEMO ? liveDemo(h.live) : `<div class="mt-14">${shot('review', 'A pull request reviewed in PR Sift')}</div>`}
    </section>
    ${core}
    ${bands(sections)}
    ${ctaBlock()}</div>`
  return layout({ path: '', title: h.title, description: h.description, body, jsonLd: [appLd, faqLd(h.faq)] })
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
    <div class="mx-auto ${wide ? 'max-w-6xl' : 'max-w-3xl'} px-4 py-14 sm:px-6 sm:py-20">
      <nav class="flex flex-wrap items-center gap-1.5 text-sm text-muted" aria-label="Breadcrumb">
        ${crumbs.map(([name, href], i) => (i < crumbs.length - 1 ? `<a href="${link(href)}" class="hover:text-ink">${esc(name)}</a>${icon('chevron-right', 'size-3.5')}` : `<span class="text-ink">${esc(name)}</span>`)).join('')}
      </nav>
      ${kicker ? `<p class="mt-8 text-sm text-muted">${esc(kicker)}</p>` : '<div class="mt-8"></div>'}
      <h1 class="mt-2 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">${esc(title)}</h1>
      <p class="mt-5 max-w-2xl text-lg leading-relaxed text-muted">${esc(description)}</p>
      ${body}
    </div>
    ${ctaBlock()}`
  return layout({
    path,
    title: `${title} | PR Sift`,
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
      ${g.setup ? `<div class="mt-10">${mcpSetup(home.mcp.setup)}</div>` : `<div class="mt-10">${video(g.video, g.title)}</div>`}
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
    `<div class="flex items-center gap-4">${avatarHtml}<div class="flex-1"><div class="flex justify-between text-sm"><span class="font-medium">${esc(name)}</span><span class="font-mono text-muted">${value}/${FEATURES.length}</span></div><div class="mt-2 h-2 overflow-hidden rounded-full bg-raised"><div class="h-full rounded-full bg-ink" style="width:${(value / FEATURES.length) * 100}%"></div></div></div></div>`
  const choose = (title, items, ic) =>
    `<div class="rounded-lg border border-line p-6"><h2 class="flex items-center gap-2.5 font-medium">${icon(ic, 'size-5')}${esc(title)}</h2><ul class="mt-4 flex flex-col gap-2.5 text-muted">${items.map((t) => `<li class="flex gap-2">${icon('check', 'mt-1 size-4 shrink-0 text-ink')}<span>${esc(t)}</span></li>`).join('')}</ul></div>`
  const body = `
      <div class="mt-10 grid gap-5 rounded-lg border border-line p-6 sm:p-8">
        ${bar('PR Sift', logo('size-10 shrink-0'), ours)}
        ${bar(c.name, iconBox(c.avatar, 'size-10'), theirs)}
        <p class="text-sm text-muted">Features below with full support count as 1, partial as ½. Checked ${esc(c.checked ?? CHECKED)}.</p>
      </div>
      <div class="relative mt-10 overflow-x-auto rounded-lg border border-line">
        <table class="w-full min-w-[620px] text-left text-[15px]">
          <thead class="bg-raised text-sm"><tr><th class="px-4 py-3 font-medium">Feature</th><th class="px-4 py-3 font-medium"><span class="flex items-center gap-2">${logo('size-5')}PR Sift</span></th><th class="px-4 py-3 font-medium"><span class="flex items-center gap-2">${icon(c.avatar, 'size-5')}${esc(c.name)}</span></th></tr></thead>
          <tbody class="divide-y divide-line">
            ${FEATURES.map(([key, ic, label]) => `<tr><th scope="row" class="px-4 py-3 align-top font-normal"><span class="flex items-center gap-2.5">${icon(ic, 'size-4 shrink-0 text-muted')}${esc(label)}</span></th>${[prSift.values[key], c.values[key]].map((v) => `<td class="px-4 py-3 align-top"><span class="flex items-start gap-2">${stateIcon(v, 'mt-0.5 size-4 shrink-0')}<span class="${v[0] === 'unknown' ? 'text-muted' : ''}">${esc(v[1])}</span></span></td>`).join('')}</tr>`).join('\n            ')}
            ${(c.extra ?? []).map(([label, ic, ours2, theirs2]) => `<tr><th scope="row" class="px-4 py-3 align-top font-normal"><span class="flex items-center gap-2.5">${icon(ic, 'size-4 shrink-0 text-muted')}${esc(label)}</span></th><td class="px-4 py-3 align-top">${esc(ours2)}</td><td class="px-4 py-3 align-top">${esc(theirs2)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="mt-3 text-sm text-muted">From ${esc(c.name)}’s official pages on ${esc(c.checked ?? CHECKED)}. "Not listed" means we found nothing there, not that it is missing. Sources: ${c.sources.map((s) => `<a href="${s}" class="underline" rel="nofollow noopener">${esc(new URL(s).hostname)}</a>`).join(', ')}.</p>
      <h2 class="mt-14 text-2xl font-semibold tracking-tight">See it in PR Sift</h2>
      <div class="mt-5 grid gap-5 sm:grid-cols-2">${c.showcase.map((v) => video(v, v)).join('')}</div>
      <div class="mt-14 grid gap-4 sm:grid-cols-2">${choose('Choose PR Sift if', c.choosePrSift, 'funnel')}${choose(`Choose ${c.name} if`, c.chooseThem, c.avatar)}</div>
      ${c.together ? `<p class="mt-5 flex gap-3 rounded-lg bg-raised p-5">${icon('info', 'mt-0.5 size-5 shrink-0')}<span>${esc(c.together)}</span></p>` : ''}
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

const AREAS = {
  Notes: 'notebook-pen',
  AI: 'bot',
  Filters: 'funnel',
  Tree: 'folder-tree',
  Review: 'git-pull-request',
  Views: 'columns-2',
  Appearance: 'sun-moon',
  Security: 'shield-check',
  License: 'scale',
}
const KINDS = { Added: 'sparkles', Fixed: 'wrench', Changed: 'refresh-cw', Security: 'shield-check' }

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

const byArea = (items) => {
  const groups = new Map()
  for (const item of items) groups.set(item.area, [...(groups.get(item.area) ?? []), item])
  return [...groups]
}

function changelogPage() {
  const counts = new Map()
  for (const r of changelog) for (const s of r.sections) for (const i of s.items) counts.set(i.area, (counts.get(i.area) ?? 0) + 1)
  const chips = `<div class="mt-10 flex flex-wrap gap-2" data-areas>
      <button type="button" data-area="" aria-pressed="true" class="area-chip inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">All<span class="opacity-60">${[...counts.values()].reduce((a, b) => a + b, 0)}</span></button>
      ${[...counts].map(([area, n]) => `<button type="button" data-area="${area}" aria-pressed="false" class="area-chip inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper">${icon(AREAS[area] ?? 'dot', 'size-4')}${esc(area)}<span class="opacity-60">${n}</span></button>`).join('')}
    </div>`
  const releases = changelog
    .map(
      (
        r,
      ) => `<article class="release mt-12 grid scroll-mt-24 gap-6 border-t border-line pt-10 lg:grid-cols-[12rem_1fr]" id="${releaseId(r.version)}">
        <div class="lg:sticky lg:top-24 lg:self-start">
          <h2 class="group flex items-center gap-2 font-mono text-2xl font-medium"><a href="#${releaseId(r.version)}" class="rounded-sm hover:underline hover:decoration-line hover:underline-offset-4">${esc(r.version)}</a><button type="button" data-copy-link="#${releaseId(r.version)}" class="flex size-7 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink" aria-label="Copy link to version ${esc(r.version)}" title="Copy link"><span data-icon-idle>${icon('link', 'size-4')}</span><span data-icon-done hidden>${icon('check', 'size-4')}</span></button></h2>
          ${r.date ? `<p class="mt-1 text-sm text-muted"><time datetime="${esc(r.date)}">${esc(r.date)}</time></p>` : ''}
        </div>
        <div class="flex flex-col gap-8">${r.sections
          .map(
            (
              s,
            ) => `<section><h3 class="flex items-center gap-2 font-medium">${icon(KINDS[s.kind] ?? 'dot', 'size-[18px]')}${esc(s.kind)}<span class="text-sm font-normal text-muted">${s.items.length}</span></h3>
            <ul class="mt-4 divide-y divide-line border-y border-line">${byArea(s.items)
              .map(
                ([area, items]) =>
                  `<li data-area="${area}" class="grid gap-2 py-4 sm:grid-cols-[8rem_1fr] sm:gap-4"><span class="inline-flex items-center gap-1.5 self-start text-sm font-medium sm:mt-0.5">${icon(AREAS[area] ?? 'dot', 'size-4 text-muted')}${esc(area)}</span><ul class="flex list-disc flex-col gap-2.5 ps-5 marker:text-muted">${items.map((i) => `<li class="leading-relaxed">${i.tag ? `<span class="me-1.5 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-muted capitalize">${esc(i.tag)}</span>` : ''}${esc(i.text)}</li>`).join('')}</ul></li>`,
              )
              .join('')}</ul></section>`,
          )
          .join('')}</div>
      </article>`,
    )
    .join('')
  const subscribe = `<div class="mt-6 flex flex-wrap gap-3">${button(`${SITE_URL}changelog/feed.xml`, `${icon('rss', 'size-4')}Subscribe`, 'secondary')}${button(`${REPO_URL}/releases`, `${icon('github', 'size-4')}Releases on GitHub`, 'secondary')}</div>`
  return article({
    path: 'changelog/',
    crumbs: [
      ['Home', ''],
      ['Changelog', 'changelog/'],
    ],
    kicker: '',
    title: 'Changelog',
    description: 'Every change to PR Sift, grouped by area.',
    metaDescription: `Release notes for every PR Sift version: what was added, changed and fixed, by area.${released[0] ? ` Latest: ${released[0].version} (${released[0].date}).` : ''}`,
    body: subscribe + chips + releases,
    jsonLd: [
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
              text: r.sections.map((sec) => `${sec.kind}: ${sec.items.map((it) => `${areaLabel(it)}: ${it.text}`).join(' ')}`).join(' '),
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
  const body = `
      <h2 class="mt-12 text-2xl font-semibold tracking-tight">Logo</h2>
      <div class="mt-5 grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col items-center gap-4 rounded-lg border border-line bg-white p-10"><img src="${link('brand/pr-sift-logo.svg')}" alt="PR Sift logo, black" class="size-24" /><a href="${link('brand/pr-sift-logo.svg')}" download class="text-sm font-medium text-black underline">Download SVG</a></div>
        <div class="flex flex-col items-center gap-4 rounded-lg border border-line bg-black p-10"><img src="${link('brand/pr-sift-logo-light.svg')}" alt="PR Sift logo, white" class="size-24" /><a href="${link('brand/pr-sift-logo-light.svg')}" download class="text-sm font-medium text-white underline">Download SVG</a></div>
      </div>
      <p class="mt-4 text-muted">A sieve: many files go in, the ones that matter come out. Black on light, white on dark. Please do not recolor it.</p>
      <h2 class="mt-12 text-2xl font-semibold tracking-tight">Name</h2>
      <p class="mt-3 text-muted">Write <strong class="text-ink">PR Sift</strong>, with a space and a capital S.</p>
      <h2 class="mt-12 text-2xl font-semibold tracking-tight">Colors and type</h2>
      <div class="mt-5 grid grid-cols-3 gap-4">${brand.colors.map(([n, hex]) => `<div class="overflow-hidden rounded-lg border border-line"><div class="h-20" style="background:${hex}"></div><div class="p-3 text-sm"><p class="font-medium">${n}</p><p class="font-mono text-muted">${hex}</p></div></div>`).join('')}</div>
      <p class="mt-4 text-muted">IBM Plex Sans and IBM Plex Mono. Green and red only mean added and removed code.</p>
      <h2 class="mt-12 text-2xl font-semibold tracking-tight">Descriptions</h2>
      <dl class="mt-5 flex flex-col gap-4">${brand.descriptions.map(([k, v]) => `<div class="rounded-lg border border-line p-5"><dt class="text-sm text-muted">${k}</dt><dd class="mt-1.5 text-[17px]">${esc(v)}</dd></div>`).join('')}</dl>
      <h2 class="mt-12 text-2xl font-semibold tracking-tight">Screenshots and videos</h2>
      <div class="mt-5 grid gap-4 sm:grid-cols-2">${['review', 'merge', 'comments', 'approve', 'settings', 'filters', 'notes', 'ai-export', 'split', 'description'].map((n) => `<a href="${media(`screenshots/${n}.webp`)}" download class="block">${shot(n, `PR Sift screenshot: ${n}`)}</a>`).join('')}</div>
      <p class="mt-4 text-muted">Videos: ${['before-after', 'tour', 'merge', 'filters', 'folders', 'smart-filters', 'review', 'notes', 'resolve', 'claude', 'theme', 'views', 'pull-list'].map((n) => `<a href="${media(`videos/${n}.mp4`)}" class="underline">${n}</a>`).join(', ')}. Social image: <a href="${media('og.png')}" class="underline">og.png</a>.</p>`
  return article({
    path: 'brand/',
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
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code class="rounded bg-raised px-1">$1</code>')
  const html = readFileSync(fileURLToPath(new URL('../../../PRIVACY.md', import.meta.url)), 'utf8')
    .split(/\n{2,}/)
    .map((block) => {
      const b = block.trim()
      if (b.startsWith('# ')) return ''
      if (b.startsWith('## ')) return `<h2 class="mt-10 text-2xl font-semibold tracking-tight">${esc(b.slice(3))}</h2>`
      if (/^[-*] /.test(b))
        return `<ul class="mt-4 list-disc ps-6 text-ink/85">${b
          .split('\n')
          .map((l) => `<li class="mt-1.5">${inline(l.replace(/^[-*] /, ''))}</li>`)
          .join('')}</ul>`
      return `<p class="mt-4 leading-relaxed text-ink/85">${inline(b.replace(/\n/g, ' '))}</p>`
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
const mdPoints = (points) => points.map(([, a, b]) => `- **${a}** ${b}`).join('\n')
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

${Object.values(home.core)
  .map((c) => `## ${c.title}\n\n${c.lead}${c.points.length ? `\n\n${mdPoints(c.points)}` : ''}`)
  .join('\n\n')}

## ${home.mcp.title} (beta)

${home.mcp.lead}

${mdPoints(home.mcp.points.map(([ic, a, b]) => [ic, `${a}.`, b]))}

${mcpMarkdown()}

## ${home.featuresIntro.title}

${home.features.map((f) => `- **${f.title}.** ${f.text}`).join('\n')}

## Questions

${mdFaq(home.faq)}
`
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
    body: `<div class="mx-auto max-w-xl px-4 py-32 text-center"><h1 class="text-4xl font-semibold">Page not found</h1><p class="mt-4 text-muted">The page moved or never existed.</p><div class="mt-8">${button(link(), 'Go home')}</div></div>`,
  }),
)
cpSync(here('src'), here('pages/src'), { recursive: true })
// The themes panel on the home page shows the extension's real colours.
for (const file of ['themes.css', 'codethemes.css']) cpSync(here(`../extension/src/content/${file}`), here(`pages/src/${file}`))

rmSync(here('public'), { recursive: true, force: true })
mkdirSync(here('public/brand'), { recursive: true })
mkdirSync(here('public/changelog'), { recursive: true })
cpSync(fileURLToPath(new URL('../../../media', import.meta.url)), here('public/media'), { recursive: true })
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
const lastmod = (file) => (file === 'changelog/index.html' && released[0] ? `<lastmod>${released[0].date}</lastmod>` : '')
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
    .filter(([path]) => path !== 'changelog/' && path !== 'guides/')
    .map(([, text]) => text.trim())
    .join('\n\n---\n\n') + '\n',
)
console.log(`${Object.keys(pages).length + 1} pages written`)
