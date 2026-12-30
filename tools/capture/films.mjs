// Films the site's pictures from the built extension: media/films/<name>-<theme>.mp4 and media/stills/*.webp. Every frame is
// a screenshot with the page's animations stepped by hand, so a film is smooth also without a graphics card. The whole
// window is always in view, never zoomed or cut. Build the extension first, then:
//   node films.mjs                 every film and still, in light and dark
//   node films.mjs hide push       only these ("stills" is a name too)
// apps/site/scripts/films.mjs holds where each step of a film starts. The run prints them: update it when they move.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { IMPORTANT } from './big-pr.mjs'
import { API, MATTERS, NOTES, open } from './page.mjs'
import { FPS, cursor, ease, encode, filmer, launch, report, step } from './stage.mjs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const WIDE = { width: 1180, height: 700 }

async function readAll(page) {
  for (let i = 0; i < IMPORTANT.length + 2; i++) {
    const file = page.locator('section[data-file]').first()
    if (!(await file.count())) return
    await file.getByText('Viewed', { exact: true }).first().click()
    await wait(480)
  }
}

/** Two more commits that change three files, as if someone pushed while the review was open. */
async function pushAgain(page, live) {
  live.diff = live.diff
    .replace('$total->quantity > 0', '$total->quantity !== 0')
    .replace("sum(quantity) as quantity')", "sum(quantity) as quantity, max(occurred_at) as last_at')")
    .replace("+    case Void = 'void';", "+    case Voided = 'voided';")
  live.sha = 'e'.repeat(40)
  await page.evaluate(() => {
    const { commits } = window.__api
    const last = commits.at(-1)
    for (const [letter, minutes] of [
      ['d', 9],
      ['e', 2],
    ])
      commits.push({
        ...last,
        sha: letter.repeat(40),
        commit: {
          message: letter,
          author: { ...last.commit.author, date: new Date(Date.now() - minutes * 60_000).toISOString() },
        },
      })
    window.dispatchEvent(new Event('focus'))
  })
  await page.getByText('New changes').waitFor()
}

// `set` puts the page on stage, `at` is where the pointer starts, `click` and `go` take a locator or a point.
const FILMS = {
  hide: {
    size: { width: 1060, height: 740 },
    at: { x: 620, y: 430 },
    async play({ start, page, set, hold, go, click, mark, key }) {
      await start()
      await page().getByRole('button', { name: 'Collapse all folders' }).first().click()
      await wait(600)
      await set()
      const folder = (name) =>
        page()
          .locator('div.group')
          .filter({ has: page().locator('span.truncate', { hasText: new RegExp(`^${name.replace('.', '\\.')}(/.*)?$`) }) })
          .first()
      mark('every file')
      await hold(1)
      await key(true)
      mark('Shift-click')
      await go(folder('.claude'), 0.9)
      await page().keyboard.down('Shift')
      for (const name of ['.claude', 'docs', 'lang', 'tests']) {
        await click(folder(name), name === '.claude' ? 0.05 : 0.4)
        await wait(350)
        await hold(0.45)
      }
      await page().keyboard.up('Shift')
      await key(false)
      mark('what is left')
      await go([640, 430], 0.9)
      await hold(2.2)
    },
  },
  push: {
    size: { width: 820, height: 740 },
    at: { x: 560, y: 560 },
    title: 'Bill by usage',
    async play({ start, page, set, hold, go, click, mark }) {
      const { live } = await start({ diff: MATTERS })
      await readAll(page())
      await set()
      mark('all read')
      await hold(1.6)
      await pushAgain(page(), live)
      mark('new push')
      await wait(1200)
      await hold(1.5)
      await click(page().getByRole('button', { name: /^Refresh/ }), 0.9)
      await page().getByText('Up to date').waitFor()
      await wait(1200)
      mark('what changed is back')
      await hold(0.6)
      await go([560, 470], 0.9)
      await hold(2.6)
    },
  },
  note: {
    size: { width: 900, height: 720 },
    async play({ start, page, set, hold, go, click, draw, mark, pointer }) {
      await start({ diff: MATTERS })
      await set()
      const line = (number) =>
        page()
          .locator('section[data-file="src/Domain/Billing/Actions/GenerateInvoice.php"] tr[data-i]')
          .filter({ has: page().locator('td:nth-last-child(3)', { hasText: new RegExp(`^${number}$`) }) })
      const middle = async (number) => {
        const box = await line(number).locator('td:nth-last-child(2)').boundingBox()
        return [box.x + 70, box.y + box.height / 2]
      }
      mark('a question')
      await hold(0.8)
      await go(await middle(20), 0.8)
      await go(line(20).getByRole('button', { name: 'Add a private note' }), 0.35)
      mark('drag')
      await page().mouse.down()
      await draw()
      await go([pointer().x, (await middle(22))[1]], 0.7)
      await hold(0.2)
      await page().mouse.up()
      await wait(200)
      await hold(0.4)
      for (const letter of 'Do plan discounts still apply here?') {
        await page().keyboard.type(letter)
        await draw()
        await draw()
      }
      await hold(0.4)
      await click(page().getByRole('button', { name: 'Save note' }), 0.7)
      await wait(400)
      mark('private')
      await hold(0.4)
      await go([640, 590], 0.8)
      await hold(2)
    },
  },
  merge: {
    size: { width: 820, height: 740 },
    title: 'Bill by usage',
    async play({ start, page, set, hold, go, click, draw, mark }) {
      await start()
      await set()
      mark('press')
      await hold(0.8)
      await click(
        page()
          .getByRole('button', { name: /^Squash and merge/ })
          .first(),
        1,
      )
      await wait(200)
      await hold(0.9)
      mark('unchecked')
      await go([660, 480], 0.5)
      const codex = page()
        .getByText(/Codex </)
        .first()
      for (let i = 1; i <= 18; i++) {
        await codex.evaluate(
          (el, part) => {
            let list = el
            while (list && !(list.scrollHeight > list.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(list).overflowY)))
              list = list.parentElement ?? list.getRootNode().host
            if (list) list.scrollTop = (list.scrollHeight - list.clientHeight) * part
          },
          ease(i / 18),
        )
        await draw()
      }
      for (const [name, seconds, pause] of [
        [
          page()
            .getByText(/Claude </)
            .first(),
          0.9,
          1.2,
        ],
        [codex, 0.4, 0.9],
      ]) {
        const box = await name.boundingBox()
        await go([box.x + 232, box.y + 10], seconds)
        await hold(pause)
      }
      mark('people stay')
      await go(
        page()
          .getByRole('dialog')
          .getByRole('button', { name: /^Squash and merge/ })
          .last(),
        0.9,
      )
      await hold(2)
    },
  },
  filter: {
    size: WIDE,
    async play({ start, page, set, hold, go, click, mark }) {
      await start()
      await set()
      const chip = (name) => page().getByRole('button', { name }).first()
      mark('every file')
      await hold(1)
      await click(chip(/^\.php/), 0.9)
      await wait(400)
      mark('one type')
      await hold(1.3)
      await click(chip(/^modified/i), 0.8)
      await wait(400)
      mark('only modified')
      await hold(1.6)
      await go([700, 520], 0.8)
      await hold(1.2)
      await click(chip(/^Reset/), 0.9)
      await wait(400)
      await hold(1.2)
    },
  },
  copy: {
    size: WIDE,
    async play({ start, page, set, hold, click, mark }) {
      await start({ diff: MATTERS, notes: NOTES })
      await set()
      mark('notes')
      await hold(1)
      await click(
        page()
          .getByRole('button', { name: /^Notes/ })
          .first(),
        0.9,
      )
      await wait(500)
      await hold(1.6)
      const dialog = page().getByRole('dialog')
      mark('pick a tool')
      await click(dialog.getByRole('button', { name: /assistant|Copy for|Choose|Send/i }).last(), 0.8)
      await wait(300)
      await hold(1.4)
      await click(page().getByRole('menuitem').or(page().getByRole('menuitemradio')).nth(1), 0.6)
      await wait(300)
      await hold(0.8)
      await click(dialog.getByRole('button', { name: /^Cop/ }).first(), 0.6)
      await wait(200)
      mark('copied')
      await hold(2)
    },
  },
  img: {
    size: WIDE,
    async play({ browser, start, set, hold, go, mark }) {
      const email = async (title, field, accent, radius) => {
        const tab = await browser.newPage({ viewport: { width: 640, height: 400 } })
        await tab.setContent(`<body style="margin:0;background:${field};color:#222;font:16px IBM Plex Sans,sans-serif;display:grid;place-items:center;height:100vh">
          <div style="width:380px;padding:30px;border-radius:${radius * 1.5}px;background:#fff;box-shadow:0 10px 30px rgb(0 0 0/.15)"><b style="font-size:24px">${title}</b>
          <p style="color:#777;margin:8px 0 22px">storefront · December</p>
          <div style="display:flex;justify-content:space-between;border-top:1px solid #eee;padding:14px 0"><span>Usage</span><b>$186.00</b></div>
          <div style="background:${accent};color:#fff;border-radius:${radius}px;padding:13px;text-align:center;font-weight:600">Pay invoice</div></div>`)
        const picture = await tab.screenshot()
        await tab.close()
        return picture
      }
      const before = await email('Invoice 1042', '#e8eaee', '#5b6470', 3)
      const after = await email('Your December invoice', '#d9f3df', '#1a7f37', 12)
      const path = 'resources/images/invoice-email.png'
      const head = [API.pull.head.sha, API.commits.at(-1).sha]
      await start({
        diff: `diff --git a/${path} b/${path}\nindex 1a2b3c4..5d6e7f8 100644\nBinary files a/${path} and b/${path} differ\n${MATTERS}`,
        raw: (url) => (head.some((sha) => url.includes(sha)) ? after : before),
      })
      await wait(1500)
      await set()
      mark('both versions')
      await hold(1)
      await go([560, 300], 0.8)
      await hold(0.8)
      await go([900, 300], 0.8)
      await hold(1.6)
    },
  },
  ai: { size: WIDE, play: assistant },
}

/** A chat beside the review: the chat is drawn, the review is the real one answering the same calls an assistant makes. */
async function assistant({ browser, theme, start, page, set, hold, draw, mark }) {
  const dark = theme === 'dark'
  const SIZE = { width: 820, height: 700 }
  const areas = ['Orders', 'Shipping', 'Catalog', 'Customers', 'Payments', 'Search', 'Support', 'Reports']
  const kinds =
    'Actions/Create Actions/Update Actions/Archive Queries/List Queries/Find Policies/Manage Jobs/Sync Events/Changed Listeners/Notify Requests/Store Requests/Edit Resources/Show Resources/Index Exports/Csv Imports/Csv Rules/Unique Casts/As Observers/Watch Mail/Send Tests/Check'.split(
      ' ',
    )
  const moved = areas.flatMap((area) =>
    kinds.map((kind) => {
      const path = `src/Domain/${area}/${kind}${area}.php`
      const [folder, name] = kind.split('/')
      return `diff --git a/${path} b/${path}\nindex 1a2b3c4..5d6e7f8 100644\n--- a/${path}\n+++ b/${path}\n@@ -3,7 +3,7 @@\n namespace Domain\\${area}\\${folder};\n \n-use App\\Models\\User;\n+use Domain\\Users\\Models\\User;\n use Illuminate\\Support\\Collection;\n \n final class ${name}${area}\n {\n`
    }),
  )
  await start({
    viewport: SIZE,
    title: 'Bill by usage',
    diff: MATTERS + moved.join(''),
    settings: { sidebarWidth: 240, assistantAccess: true },
  })
  const review = page()
  await wait(400)
  const call = (method, params) =>
    review.evaluate(
      ([method, params]) =>
        new Promise((resolve) => {
          const port = window.__ports.at(-1)
          const id = String(Math.random())
          port.wait[id] = resolve
          for (const listener of port.listeners) listener({ id, method, params })
        }),
      [method, params],
    )

  const colour = dark
    ? { page: '#0d0d0d', ink: '#f5f5f5', line: '#333', field: '#262626', quiet: '#a8a8a8' }
    : { page: '#fff', ink: '#161616', line: '#dedede', field: '#f3f3f3', quiet: '#666' }
  const font = (weight) =>
    `@font-face{font-family:Plex;font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(root(`apps/extension/src/assets/fonts/ibm-plex-sans-latin-${weight}-normal.woff2`)).toString('base64')})}`
  const icon = (path) => readFileSync(root(`apps/site/${path}.svg`), 'utf8')
  const brand = (slug) => icon(`node_modules/simple-icons/icons/${slug}`)
  const ASK = 'Mark the files where only an import path changed as viewed'
  const chat = await browser.newPage({ viewport: WIDE, deviceScaleFactor: 2 })
  await chat.setContent(`<style>${font(400)}${font(500)}${font(600)}
    *{box-sizing:border-box}
    body{margin:0;display:grid;grid-template-columns:360px ${SIZE.width}px;height:${SIZE.height}px;font:400 16px/1.45 Plex;background:${colour.page};color:${colour.ink}}
    main{display:flex;flex-direction:column;padding:22px 20px 20px;border-right:1px solid ${colour.line}}
    #talk{flex:1;display:grid;align-content:start;gap:16px}
    #talk>*{transition:opacity .25s,transform .3s}
    .later{opacity:0;transform:translateY(14px)}
    .you{justify-self:end;max-width:285px;padding:11px 15px;border-radius:17px;background:${colour.field}}
    .tool{display:flex;gap:11px;align-items:center;padding:12px 14px;border-radius:14px;background:${colour.field};font-size:15px}
    .tool b{display:block;font-weight:600}
    .tool span,#ask.empty,footer{color:${colour.quiet}}
    #box{border-radius:18px;padding:14px 16px 12px;box-shadow:inset 0 0 0 1.5px ${colour.line};min-height:104px;display:flex;flex-direction:column;justify-content:space-between;gap:10px}
    footer{display:flex;gap:12px;align-items:center}
    footer svg{width:18px;height:18px;fill:currentColor}
    footer i{margin-left:auto;width:30px;height:30px;border-radius:50%;background:${colour.ink};display:grid;place-items:center}
    footer i svg{width:17px;fill:none;stroke:${colour.page};stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
    img{width:${SIZE.width}px;height:${SIZE.height}px;display:block}
  </style><main><div id="talk"><div class="you later">${ASK}</div>
    <div class="tool later"><svg width="30" height="30" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${dark ? '#fff' : '#000'}"/><path d="M22 28h56L57 53v20l-14-7V53L22 28Z" fill="none" stroke="${dark ? '#000' : '#fff'}" stroke-width="8" stroke-linejoin="round"/></svg><div><b>PR Sift</b><span id="does">Reading ${moved.length + IMPORTANT.length} files</span></div></div>
    <div class="later">Done. In ${moved.length} files, only an import path changed. The rest are left for you.</div></div>
    <div id="box"><div id="ask" class="empty">Ask about this pull request</div><footer>${brand('claudecode')}${icon('assets/brands/openai')}${icon('assets/brands/antigravity')}${brand('cursor')}${brand('githubcopilot')}<i><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></i></footer></div></main><img id="review">`)
  await chat.evaluate(() => document.fonts.ready)
  const mirror = async () => {
    await review.evaluate(step, 1000 / FPS)
    const shot = await review.screenshot({ type: 'jpeg', quality: 96, animations: 'allow' })
    await chat.evaluate(
      async (src) => {
        const img = document.getElementById('review')
        img.src = src
        await img.decode()
      },
      `data:image/jpeg;base64,${shot.toString('base64')}`,
    )
  }
  const show = (index) => chat.evaluate((i) => document.getElementById('talk').children[i].classList.remove('later'), index)
  const type = (text, empty = false) =>
    chat.evaluate(
      ([text, empty]) => {
        const ask = document.getElementById('ask')
        ask.textContent = text
        ask.classList.toggle('empty', empty)
      },
      [text, empty],
    )
  await mirror()
  await set(chat)

  mark('ask')
  await hold(0.5)
  for (let i = 2; i <= ASK.length; i += 2) {
    await type(`${ASK.slice(0, i)}|`)
    await draw()
  }
  await hold(0.4)
  await type('Ask about this pull request', true)
  await show(0)
  await hold(0.5)
  await show(1)
  mark('it marks them')
  await hold(1.4)
  const { files } = (await call('snapshot', {})).result
  const easy = files.filter((file) => !IMPORTANT.includes(file.filename))
  await call('setViewed', {
    files: easy.map((file) => ({ name: file.filename, hash: file.hash })),
    viewed: true,
    reason: 'Only an import path changed',
  })
  await chat.evaluate((count) => (document.getElementById('does').textContent = `Marked ${count} files as viewed`), easy.length)
  for (let i = 0; i < 24; i++) {
    await mirror()
    await draw()
  }
  await wait(800)
  await mirror()
  await show(2)
  mark('the rest is yours')
  await hold(3.2)
}

// The state badge folds when the bar is narrow and would show half cut.
const hideCutBadges = (page) =>
  page.evaluate(() => {
    const texts = document.createTreeWalker(document.getElementById('pr-sift-host').shadowRoot, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) if (texts.currentNode.textContent.trim() === 'Ready to merge') break
    let line = texts.currentNode.parentElement
    while (line && line.children.length < 3) line = line.parentElement
    if (!line) return
    let box = line
    while (box.parentElement && getComputedStyle(box).overflowX === 'visible') box = box.parentElement
    const edge = box.getBoundingClientRect().right
    for (const badge of line.children) {
      const { right, width } = badge.getBoundingClientRect()
      if (right > edge + 1 || (width < 44 && badge.scrollWidth > badge.clientWidth + 4)) badge.style.visibility = 'hidden'
    }
  })

function shiftKey([on, dark]) {
  let key = document.getElementById('demo-key')
  if (!key) {
    key = document.createElement('div')
    key.id = 'demo-key'
    key.textContent = '⇧ Shift'
    document.documentElement.append(key)
  }
  Object.assign(key.style, {
    position: 'fixed',
    left: 0,
    top: 0,
    zIndex: 2147483647,
    font: '600 15px IBM Plex Sans, sans-serif',
    padding: '6px 12px',
    borderRadius: '9px',
    color: dark ? '#111' : '#fff',
    background: dark ? '#f4f4f2' : '#161616',
    boxShadow: '0 6px 18px rgb(0 0 0 / .3)',
    opacity: on ? 1 : 0,
    transition: 'opacity .15s',
  })
}

async function film(name, theme) {
  const { size, at = { x: 760, y: 470 }, title, play } = FILMS[name]
  const browser = await launch()
  const dir = mkdtempSync(`${tmpdir()}/pr-sift-film-`)
  const camera = filmer(dir, at)
  try {
    await play({
      ...camera,
      browser,
      theme,
      page: () => camera.page,
      pointer: () => camera.at,
      key: (on) => camera.page.evaluate(shiftKey, [on, theme === 'dark']),
      start: async (options) => {
        const opened = await open(browser, { theme, viewport: size, title, ...options })
        camera.page = opened.page
        return opened
      },
      set: async (drawn) => {
        if (drawn) camera.page = drawn
        else {
          await hideCutBadges(camera.page)
          await camera.page.evaluate(cursor)
        }
        await camera.place()
        await wait(500)
      },
    })
    mkdirSync(root('media/films'), { recursive: true })
    encode(dir, root(`media/films/${name}-${theme}.mp4`))
    report(`${name}-${theme}`, camera)
  } finally {
    await browser.close()
    rmSync(dir, { recursive: true, force: true })
  }
}

// Each look with the code colours it is shown with, large and as the small button that picks it.
const LOOKS = { prsift: 'github', github: 'github', catppuccin: 'catppuccin', soft: 'gruvbox', mono: 'solarized' }

async function stills(theme) {
  const browser = await launch()
  const canvas = await browser.newPage()
  mkdirSync(root('media/stills'), { recursive: true })
  const save = async (name, page, width) => {
    const { width: x, height: y } = page.viewportSize()
    await page.mouse.move(x - 3, y - 3)
    await wait(400)
    const png = await page.screenshot({ animations: 'disabled' })
    const data = await canvas.evaluate(
      async ([src, width]) => {
        const picture = await createImageBitmap(await (await fetch(src)).blob())
        const height = Math.round((picture.height * width) / picture.width)
        const small = await createImageBitmap(picture, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' })
        const paper = Object.assign(document.createElement('canvas'), { width, height })
        paper.getContext('2d').drawImage(small, 0, 0)
        return paper.toDataURL('image/webp', 0.9).split(',')[1]
      },
      [`data:image/png;base64,${png.toString('base64')}`, width],
    )
    writeFileSync(root(`media/stills/${name}-${theme}.webp`), Buffer.from(data, 'base64'))
  }

  const home = await open(browser, { theme, viewport: { width: 1320, height: 783 }, settings: { sidebarWidth: 290 } })
  await save('home', home.page, 2640)
  await home.context.close()
  for (const [style, codeTheme] of Object.entries(LOOKS)) {
    const look = { theme, style, diff: MATTERS, settings: { codeTheme, sidebarWidth: 270 } }
    const large = await open(browser, { ...look, viewport: WIDE })
    await save(`look-${style}`, large.page, 2360)
    if (style === 'soft') await save('past-soft', large.page, 840)
    await large.context.close()
    const small = await open(browser, { ...look, viewport: { width: 480, height: 430 }, scale: 3 })
    await save(`mini-${style}`, small.page, 720)
    await small.context.close()
  }
  const push = await open(browser, { theme, viewport: WIDE, diff: MATTERS })
  await readAll(push.page)
  await pushAgain(push.page, push.live)
  await push.page.getByRole('button', { name: /^Refresh/ }).click()
  await push.page.getByText('Up to date').waitFor()
  await save('past-push', push.page, 840)
  await push.context.close()
  Object.assign(API.pull, { mergeable: false, mergeable_state: 'dirty' })
  const state = await open(browser, { theme, viewport: WIDE })
  await save('past-state', state.page, 840)
  await browser.close()
  console.log(`stills-${theme}`)
}

const [first, only] = process.argv.slice(2)
if (only === 'light' || only === 'dark') await (first === 'stills' ? stills(only) : film(first, only))
else {
  const names = process.argv.length > 2 ? process.argv.slice(2) : [...Object.keys(FILMS), 'stills']
  const unknown = names.filter((name) => name !== 'stills' && !FILMS[name])
  if (unknown.length) throw new Error(`No film called ${unknown.join(', ')}. There are: ${Object.keys(FILMS).join(', ')}, stills`)
  const jobs = names.flatMap((name) => [
    [name, 'light'],
    [name, 'dark'],
  ])
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...job], { stdio: 'inherit' })
      if (await new Promise((resolve) => child.on('exit', resolve))) process.exitCode = 1
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, work))
}
