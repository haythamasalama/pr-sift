// Films the pull request list: media/videos/pull-list.mp4 for the site and pull-list.gif for the README. Every frame is a
// screenshot with the page's animations stepped by hand, so the video is smooth also without a graphics card. Build the
// extension first.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import ffmpeg from 'ffmpeg-static'
import { chromium } from 'playwright'
import { DIFF } from './demo-pr.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const CONTENT = root('apps/extension/dist/content.js')
const HIGHLIGHTER = root('apps/extension/dist/highlighter.js')
const VIDEO = root('media/videos/pull-list')
const FPS = 30
const SIZE = { width: 1120, height: 700 }
const SCALE = 2
const OWNER = 'acme'
const REPO = 'storefront'
const LIST_URL = `https://github.com/${OWNER}/${REPO}/pulls`

const LABELS = { feature: '1f6feb', bug: 'd73a4a', refactor: '8957e5', checked: '0e8a16', search: '0b8f7d', 'needs design': 'c2418b' }
const PEOPLE = {
  samchen: '#1f6f5c',
  mayaokafor: '#8a4b9e',
  alexrivera: '#a3541b',
  ninapark: '#a33a5a',
  haythamasalama: '#3f3f46',
  [OWNER]: '#c2410c',
}
const ME = 'haythamasalama'

// number, title, author, branch, minutes ago, added, removed, comments, checks, decision, asks for my review, merge state, labels
const PULLS = [
  [
    482,
    'feat(billing): usage-based invoices',
    'samchen',
    'feat/usage-invoices',
    12,
    386,
    28,
    7,
    'SUCCESS',
    'REVIEW_REQUIRED',
    true,
    'BLOCKED',
    ['feature'],
  ],
  [
    479,
    'fix(checkout): keep coupons on refresh',
    'mayaokafor',
    'fix/coupon-refresh',
    60,
    42,
    9,
    1,
    'SUCCESS',
    'REVIEW_REQUIRED',
    true,
    'BLOCKED',
    ['bug'],
  ],
  [
    476,
    'fix(stock): stop selling the last item twice',
    'alexrivera',
    'fix/stock-race',
    180,
    91,
    20,
    6,
    'SUCCESS',
    'REVIEW_REQUIRED',
    true,
    'BLOCKED',
    ['bug'],
  ],
  [
    474,
    'feat(search): match products with a typo',
    'samchen',
    'feat/fuzzy-search',
    300,
    388,
    52,
    11,
    'PENDING',
    'CHANGES_REQUESTED',
    false,
    'BLOCKED',
    ['feature', 'search'],
  ],
  [
    471,
    'fix(auth): sign out every tab at once',
    'ninapark',
    'fix/sign-out-tabs',
    1500,
    67,
    14,
    4,
    'SUCCESS',
    'APPROVED',
    false,
    'CLEAN',
    ['bug'],
  ],
  [
    468,
    'refactor(mail): one receipt template',
    'mayaokafor',
    'refactor/receipts',
    1700,
    156,
    240,
    1,
    'SUCCESS',
    'REVIEW_REQUIRED',
    false,
    'DIRTY',
    ['refactor'],
  ],
  [
    463,
    'perf(orders): skip the unused total count',
    ME,
    'perf/order-count',
    2900,
    12,
    31,
    2,
    'FAILURE',
    'REVIEW_REQUIRED',
    false,
    'BLOCKED',
    ['refactor'],
  ],
  [
    459,
    'feat(invoices): new layout for long invoices',
    'ninapark',
    'feat/invoice-layout',
    5800,
    530,
    118,
    0,
    'SUCCESS',
    null,
    false,
    'DRAFT',
    ['feature'],
  ],
]

function chromeMock({ store, pulls, labels, me, owner, repo }) {
  const listeners = new Set()
  const local = {
    get: async (key) => (typeof key === 'string' ? (key in store ? { [key]: store[key] } : {}) : { ...store }),
    set: async (values) => {
      const changes = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { oldValue: store[k], newValue: v }]))
      Object.assign(store, values)
      for (const l of listeners) l(changes, 'local')
    },
    remove: async (key) => void delete store[key],
  }
  const approved = new Set()
  const raw = ([number, title, author, branch, minutes, additions, deletions, comments, checks, decision, , state, names]) => ({
    number,
    title,
    url: `https://github.com/${owner}/${repo}/pull/${number}`,
    isDraft: state === 'DRAFT',
    isCrossRepository: false,
    updatedAt: new Date(Date.now() - minutes * 60_000).toISOString(),
    reviewDecision: approved.has(number) ? 'APPROVED' : decision,
    headRefName: branch,
    headRefOid: String(number).padStart(40, 'a'),
    baseRefName: 'main',
    additions,
    deletions,
    viewerLatestReview: approved.has(number) ? { state: 'APPROVED' } : null,
    repository: { name: repo, viewerPermission: 'WRITE', owner: { login: owner } },
    author: { login: author, avatarUrl: `https://avatars.githubusercontent.com/${author}` },
    labels: { nodes: names.map((name) => ({ name, color: labels[name] })) },
    comments: { totalCount: comments },
    mergeable: state === 'DIRTY' ? 'CONFLICTING' : 'MERGEABLE',
    mergeStateStatus: approved.has(number) ? 'CLEAN' : state,
    commits: { nodes: [{ commit: { statusCheckRollup: { state: checks } } }] },
  })
  const answer = ({ path: full, method, body }) => {
    const path = full.split('?')[0]
    if (path === '/graphql') {
      const nodes = pulls.map(raw)
      return {
        data: {
          viewer: { login: me },
          repository: { pullRequests: { totalCount: nodes.length, nodes, pageInfo: { hasNextPage: false, endCursor: null } } },
          waiting: { issueCount: 0, nodes: pulls.filter((p) => p[10] && !approved.has(p[0])).map(raw) },
        },
      }
    }
    if (path === '/user') return { login: me }
    if (path === `/repos/${owner}/${repo}/labels`) return Object.entries(labels).map(([name, color]) => ({ name, color }))
    if (/\/issues\/\d+\/labels$/.test(path) && method === 'POST') {
      pulls.find((p) => p[0] === Number(path.match(/issues\/(\d+)/)[1]))[12].push(...body.labels)
      return []
    }
    const pull = pulls.find((p) => path.includes(`/pulls/${p[0]}`))
    if (pull && method === 'POST' && path.endsWith('/reviews')) {
      approved.add(pull[0])
      return { id: 1, state: 'APPROVED' }
    }
    if (pull && /\/pulls\/\d+$/.test(path)) {
      const { headRefOid: sha, headRefName: ref } = raw(pull)
      return {
        title: pull[1],
        body: '',
        commits: 4,
        state: 'open',
        mergeable: true,
        mergeable_state: 'clean',
        user: { login: pull[2] },
        head: { sha, ref, label: `${owner}:${ref}` },
        base: { ref: 'main', sha: 'b' },
        labels: [],
      }
    }
    if (/\/repos\/[^/]+\/[^/]+$/.test(path)) return { allow_squash_merge: true, permissions: { push: true } }
    if (path.includes('check-runs')) return { check_runs: [] }
    if (path.endsWith('/status')) return { statuses: [] }
    return []
  }
  window.chrome = {
    runtime: {
      id: 'pr-sift-demo',
      getManifest: () => ({ version: '1.0.0' }),
      sendMessage: (m, cb) => cb?.(m.type === 'gh' ? { ok: true, status: 200, data: answer(m) } : { ok: false, status: 0 }),
    },
    storage: { local, onChanged: { addListener: (l) => listeners.add(l), removeListener: (l) => listeners.delete(l) } },
  }
}

function cursor() {
  const dot = document.createElement('div')
  dot.id = 'demo-cursor'
  Object.assign(dot.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: '26px',
    height: '26px',
    margin: '-2px 0 0 -5px',
    zIndex: '2147483647',
    pointerEvents: 'none',
    background:
      "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M4 2l15 11-6.5 1.2L16 21l-3 1.4-3.4-6.7L4 20z' fill='black' stroke='white' stroke-width='1.6' stroke-linejoin='round'/></svg>\") no-repeat center / contain",
  })
  document.documentElement.append(dot)
}

// Moves every running animation one frame forward and stops it there, so what is drawn never depends on how long a screenshot takes.
function step(ms) {
  const roots = [document, document.getElementById('pr-sift-host')?.shadowRoot].filter(Boolean)
  for (const animation of new Set(roots.flatMap((r) => r.getAnimations()))) {
    if (!animation.__at) {
      animation.pause()
      animation.__at = 0.001
    }
    animation.__at += ms
    const end = animation.effect?.getComputedTiming().endTime ?? 0
    if (animation.__at >= end && Number.isFinite(Number(end))) animation.finish()
    else animation.currentTime = animation.__at
  }
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

async function film(browser, dir, play) {
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: SCALE, colorScheme: 'dark' })
  const store = {
    token: 'demo',
    settings: { theme: 'dark', themeStyle: 'prsift', sidebarWidth: 250 },
    autoOpenTipDismissed: true,
    autoOpenListTipDismissed: true,
    mcpTipShown: true,
    seenNew: ['auto-open', 'co-authors', 'saved-filters', 'updates'],
  }
  await context.addInitScript(chromeMock, { store, pulls: PULLS, labels: LABELS, me: ME, owner: OWNER, repo: REPO })
  await context.route(/^https:/, (route) => {
    const url = new URL(route.request().url())
    const person = url.pathname.slice(1).replace(/\.png$/, '')
    if (PEOPLE[person])
      return route.fulfill({
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${PEOPLE[person]}"/><text x="20" y="27" font-size="20" fill="#fff" text-anchor="middle" font-family="sans-serif">${person[0].toUpperCase()}</text></svg>`,
      })
    if (url.pathname.endsWith('.diff')) return route.fulfill({ contentType: 'text/plain', body: DIFF })
    const pull = PULLS.find(([number]) => url.pathname.includes(`/pull/${number}`))
    return route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>Pull requests</title><body style="background:#000"><h1 class="js-issue-title">${pull?.[1] ?? ''}</h1></body>`,
    })
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => console.error(String(e)))
  await page.goto(LIST_URL)
  await page.addScriptTag({ path: HIGHLIGHTER })
  await page.addScriptTag({ path: CONTENT })
  await page.getByRole('button', { name: /PR Sift/ }).click()
  await page.getByText('8 open pull requests').waitFor()
  await page.waitForTimeout(1200)
  await page.evaluate(cursor)

  let frame = 0
  let at = { x: SIZE.width * 0.6, y: SIZE.height * 0.7 }
  const draw = async () => {
    await page.evaluate(step, 1000 / FPS)
    await page.screenshot({
      path: `${dir}/${String(frame++).padStart(4, '0')}.jpg`,
      type: 'jpeg',
      quality: 95,
      animations: 'allow',
      caret: 'initial',
    })
  }
  const place = async () => {
    await page.mouse.move(at.x, at.y)
    await page.evaluate(({ x, y }) => (document.getElementById('demo-cursor').style.transform = `translate(${x}px, ${y}px)`), at)
  }
  const hold = async (seconds) => {
    for (let i = 0; i < Math.round(seconds * FPS); i++) await draw()
  }
  const go = async (target, seconds = 0.6) => {
    const box = await target.boundingBox()
    if (!box) throw new Error(`Nothing to point at: ${target}`)
    const from = at
    const to = { x: box.x + Math.min(box.width / 2, 120), y: box.y + box.height / 2 }
    const frames = Math.round(seconds * FPS)
    for (let i = 1; i <= frames; i++) {
      const k = ease(i / frames)
      at = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
      await place()
      await draw()
    }
  }
  const click = async (target, seconds) => {
    await go(target, seconds)
    await page.mouse.down()
    await draw()
    await page.mouse.up()
    await draw()
  }
  await place()
  const marks = []
  await play({ page, hold, click, mark: (text) => marks.push({ text, at: frame / FPS }) })
  await context.close()
  return { seconds: frame / FPS, marks }
}

// Each mark is where a step of the story starts, for the captions of the README picture.
async function story({ page, hold, click, mark }) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const tick = (number) => page.getByRole('checkbox', { name: `Select #${number}` })
  mark('Your reviews on top')
  await hold(1.1)
  mark('Click a label to filter')
  await click(button('Filter by the label bug').first(), 0.7)
  await hold(0.8)
  mark('Tick a few')
  await click(tick(479), 0.55)
  await click(tick(476), 0.35)
  await hold(0.4)
  mark('Label them together')
  await click(button('Labels'), 0.6)
  await hold(0.3)
  await click(page.getByRole('checkbox', { name: 'checked' }), 0.5)
  await hold(0.5)
  await page.keyboard.press('Escape')
  await hold(0.3)
  mark('Approve them together')
  await click(page.getByRole('region', { name: 'Selected pull requests' }).getByRole('button', { name: /^Approve/ }), 0.5)
  await hold(0.7)
  await click(page.getByRole('dialog').getByRole('button', { name: /^Approve/ }), 0.5)
  await hold(1.2)
  await click(button('Clear the selection'), 0.45)
  await hold(0.15)
  await click(button('Clear all'), 0.55)
  await hold(0.4)
  mark('Open one and read')
  await click(page.getByRole('link', { name: PULLS[0][1] }), 0.6)
  await hold(2)
}

const run = (...args) => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args])

// The README picture puts the list on a coloured field under a heading, as the still pictures of the other features do.
const README = { width: 1200, height: 884, x: 52, y: 146, panel: 1096, field: '#ffb3d9' }

async function fields(browser, dir, captions) {
  const font = (weight) =>
    `@font-face{font-family:Plex;font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(root(`apps/extension/src/assets/fonts/ibm-plex-sans-latin-${weight}-normal.woff2`)).toString('base64')})}`
  const page = await browser.newPage({ viewport: { width: README.width, height: README.height } })
  await page.setContent(`<style>${font(500)}${font(600)}
    body{margin:0;overflow:hidden;font-family:Plex;color:#2b0a1d}
    .hole{position:absolute;left:${README.x}px;top:${README.y}px;width:${README.panel}px;height:${(README.panel * SIZE.height) / SIZE.width}px;border-radius:14px;
      box-shadow:0 0 0 1px rgb(0 0 0/.5),0 18px 40px -6px rgb(60 0 30/.4),0 0 0 2000px ${README.field}}
    header{position:absolute;inset:48px 54px auto;display:flex;align-items:baseline;justify-content:space-between}
    h1{margin:0;font-size:50px;line-height:60px;font-weight:600;letter-spacing:-.02em}
    p{margin:0;font-size:28px;font-weight:500}
  </style><div class="hole"></div><header><h1>All your pull requests in one list</h1><p></p></header>`)
  await page.evaluate(() => document.fonts.ready)
  for (const [i, text] of captions.entries()) {
    await page.locator('p').evaluate((el, text) => (el.textContent = text), text)
    await page.screenshot({ path: `${dir}/field-${i}.png`, omitBackground: true })
  }
  await page.close()
}

function readmeGif(dir, { seconds, marks }) {
  const { width, height, x, y, panel } = README
  const inputs = marks.flatMap((_, i) => ['-i', `${dir}/field-${i}.png`])
  const layers = marks.map(({ at }, i) => {
    const end = marks[i + 1]?.at ?? seconds + 1
    return `[${i ? `v${i}` : 'base'}][${i + 1}]overlay=enable='gte(t,${at})*lt(t,${end})'[v${i + 1}]`
  })
  run(
    ...['-i', `${VIDEO}.mp4`, ...inputs, '-filter_complex'],
    [
      `[0]fps=12,scale=${panel}:-2:flags=lanczos,pad=${width}:${height}:${x}:${y}:black[base]`,
      ...layers,
      `[v${marks.length}]split[a][b]`,
      '[a]palettegen=max_colors=256:stats_mode=full[p]',
      '[b][p]paletteuse=dither=none:diff_mode=rectangle',
    ].join(';'),
    `${VIDEO}.gif`,
  )
}

const dir = mkdtempSync(`${tmpdir()}/pull-list-`)
const browser = await chromium.launch({ executablePath: process.env.PR_SIFT_CHROMIUM })
try {
  const take = await film(browser, dir, story)
  await fields(
    browser,
    dir,
    take.marks.map(({ text }) => text),
  )
  const encode = [
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '20',
    '-tune',
    'animation',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
  ]
  run('-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, '-vf', 'scale=1920:-2:flags=lanczos', ...encode, `${VIDEO}.mp4`)
  run('-i', `${dir}/0000.jpg`, '-vf', 'scale=1920:-2:flags=lanczos', '-q:v', '3', `${VIDEO}.jpg`)
  readmeGif(dir, take)
  console.log(`pull-list ${take.seconds.toFixed(1)}s`)
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
