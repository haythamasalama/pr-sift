const html = document.documentElement
const systemDark = matchMedia('(prefers-color-scheme: dark)')

// White sits under the page you are on and slides to the link you point at or press.
const menu = document.querySelector('.menu')
const menuMark = menu.querySelector('.menu-mark')
const current = menu.querySelector('[aria-current]')
function moveMark(link) {
  // From nowhere it appears in place; only between two links does it slide.
  menuMark.classList.toggle('is-still', !menuMark.classList.contains('is-on'))
  if (link) {
    menuMark.style.setProperty('--x', `${link.offsetLeft}px`)
    menuMark.style.setProperty('--w', `${link.offsetWidth}px`)
    void menuMark.offsetWidth
  }
  menuMark.classList.toggle('is-on', Boolean(link))
}
menu.addEventListener('pointerover', (event) => {
  if (event.pointerType === 'mouse') moveMark(event.target.closest('.menu-link') ?? current)
})
menu.addEventListener('pointerleave', () => moveMark(current))
menu.addEventListener('click', (event) => {
  const link = event.target.closest('.menu-link')
  if (link) moveMark(link)
})
document.fonts.ready.then(() => moveMark(current))
addEventListener('resize', () => moveMark(current))

const themeChoices = document.querySelectorAll('[data-theme-choice]')
const themeColors = document.querySelectorAll('meta[name="theme-color"]')
const deviceMode = () => (systemDark.matches ? 'dark' : 'light')
const readTheme = (value) => (value === 'light' || value === 'dark' ? value : 'system')

function applyTheme(mode) {
  const dark = (mode === 'system' ? deviceMode() : mode) === 'dark'
  html.dataset.theme = mode
  if (html.classList.contains('dark') !== dark) {
    // Every colour changes in the same frame instead of fading at its own speed.
    html.dataset.themeSwitching = ''
    html.classList.toggle('dark', dark)
    void getComputedStyle(html).color
    requestAnimationFrame(() => requestAnimationFrame(() => delete html.dataset.themeSwitching))
  }
  // The browser's own bar follows the page, not only the device.
  for (const meta of themeColors) meta.content = dark ? meta.dataset.dark : meta.dataset.light
  for (const choice of themeChoices) choice.setAttribute('aria-pressed', String(choice.dataset.themeChoice === mode))
}

function setTheme(mode) {
  applyTheme(mode)
  try {
    if (mode === 'system') localStorage.removeItem('theme')
    else localStorage.setItem('theme', mode)
  } catch {
    // Private windows can refuse storage; the choice then lasts for this page.
  }
}

applyTheme(readTheme(html.dataset.theme))
systemDark.addEventListener('change', () => {
  if (html.dataset.theme === 'system') applyTheme('system')
})
// Other open tabs of the site follow the choice.
addEventListener('storage', (event) => {
  if (event.key === 'theme' || event.key === null) applyTheme(readTheme(event.newValue))
})
for (const choice of themeChoices) choice.addEventListener('click', () => setTheme(choice.dataset.themeChoice))

// The guide shows the setup of the chosen assistant.
const mcp = document.querySelector('[data-mcp]')
mcp?.addEventListener('click', async (event) => {
  const tab = event.target.closest('[data-mcp-tab]')
  if (tab) {
    for (const t of mcp.querySelectorAll('[data-mcp-tab]')) t.setAttribute('aria-pressed', String(t === tab))
    for (const pane of mcp.querySelectorAll('[data-mcp-pane]')) pane.hidden = pane.dataset.mcpPane !== tab.dataset.mcpTab
    return
  }
  const copy = event.target.closest('[data-mcp-copy]')
  if (!copy) return
  await navigator.clipboard.writeText(copy.previousElementSibling.textContent)
  copy.dataset.done = ''
  setTimeout(() => delete copy.dataset.done, 1800)
})

const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches
const PAUSE = '<path d="M4 2.5h2.8v11H4zM9.2 2.5H12v11H9.2z"/>'
const PLAY = '<path d="M4.5 2.3v11.4c0 .5.6.8 1 .5l8-5.7a.6.6 0 0 0 0-1l-8-5.7c-.4-.3-1 0-1 .5z"/>'

// A window plays one film while it is on screen. Its steps jump to a moment of it, or, in What's new, each one is its own film.
class Film {
  constructor(stage) {
    this.stage = stage
    this.deck = stage.closest('.deck')
    this.steps = [...(this.deck ?? stage).parentElement.querySelectorAll('.steps button')]
    this.playlist = this.steps.some((step) => step.dataset.film)
    this.index = 0
    if (this.deck) this.showNext()
    this.visible = false
    this.paused = REDUCED_MOTION
    this.bones = stage.querySelector('.bones')
    this.button = stage.querySelector('.film-play')
    this.video = Object.assign(document.createElement('video'), {
      muted: true,
      loop: !this.playlist,
      playsInline: true,
      preload: 'none',
    })
    this.video.setAttribute('aria-hidden', 'true')
    stage.querySelector('.window-view').append(this.video)
    this.video.addEventListener('loadeddata', () => {
      this.video.classList.add('is-ready')
      this.bones.hidden = true
    })
    this.video.addEventListener('ended', () => this.playlist && this.pick((this.index + 1) % this.steps.length))
    this.button.addEventListener('click', () => {
      this.paused = !this.paused
      this.update()
    })
    this.steps.forEach((step, index) =>
      step.addEventListener('click', () => {
        if (!REDUCED_MOTION) this.paused = false
        if (this.playlist) this.pick(index)
        else {
          this.video.currentTime = Number(step.dataset.at) + 0.02
          this.update()
        }
      }),
    )
    this.update()
  }

  // The film of the current theme, from the same moment when only the theme changed.
  load() {
    const name = this.playlist ? this.steps[this.index].dataset.film : this.stage.dataset.film
    const source = `${import.meta.env.BASE_URL}media/films/${name}-${html.classList.contains('dark') ? 'dark' : 'light'}.mp4`
    if (this.source === source) return
    const time = this.name === name ? this.video.currentTime : 0
    this.name = name
    this.source = source
    this.video.classList.remove('is-ready')
    this.bones.hidden = false
    this.video.preload = 'auto'
    this.video.src = source
    if (time) this.video.addEventListener('loadedmetadata', () => (this.video.currentTime = time), { once: true })
  }

  update() {
    this.button.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${this.paused ? PLAY : PAUSE}</svg>`
    this.button.toggleAttribute('data-paused', this.paused)
    this.button.setAttribute('aria-label', this.paused ? 'Play' : 'Pause')
    if (!this.visible) return this.video.pause()
    this.load()
    if (this.paused) this.video.pause()
    else this.video.play().catch(() => undefined)
    this.tick()
  }

  // The bars over the steps move only while their film runs, so a page nobody looks at does no work.
  tick() {
    if (!this.steps.length || this.ticking) return
    this.ticking = true
    const frame = () => {
      this.progress()
      this.ticking = this.visible && !this.paused
      if (this.ticking) requestAnimationFrame(frame)
    }
    frame()
  }

  // The sheets behind the front one wear the colours of what comes next.
  showNext() {
    const field = (offset) => `var(--${this.steps[(this.index + offset) % this.steps.length].dataset.field})`
    this.deck?.style.setProperty('--next', field(1))
    this.deck?.style.setProperty('--after', field(2))
    return field(0)
  }

  // The front sheet falls away and the one behind it comes forward.
  deal() {
    if (!this.deck || REDUCED_MOTION) return
    const [near, far] = this.deck.querySelectorAll(':scope > i')
    const timing = { duration: 460, easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)' }
    const gone = Object.assign(document.createElement('i'), { className: 'is-gone' })
    gone.style.background = getComputedStyle(this.stage).backgroundColor
    this.deck.append(gone)
    gone
      .animate({ transform: ['none', 'translateY(56px) scale(0.97)'], opacity: [1, 0] }, { ...timing, duration: 340 })
      .finished.then(() => gone.remove())
    this.stage.animate({ transform: ['translateY(-14px) scale(0.955)', 'none'] }, timing)
    near.animate({ transform: ['translateY(-14px) scale(0.955)', 'none'] }, timing)
    far.animate({ transform: ['translateY(14px) scale(0.955)', 'none'], opacity: [0, 1] }, timing)
  }

  pick(index) {
    if (index !== this.index) this.deal()
    this.index = index
    this.stage.style.setProperty('--field', this.showNext())
    this.video.currentTime = 0
    this.update()
  }

  progress() {
    const { currentTime, duration } = this.video
    const end = duration || 10
    const starts = this.steps.map((step) => Number(step.dataset.at))
    const now = this.playlist ? this.index : starts.findLastIndex((start) => currentTime >= start - 0.05)
    this.steps.forEach((step, i) => {
      const [from, to] = this.playlist ? [0, end] : [starts[i], starts[i + 1] ?? end]
      const done = i === now ? Math.min(1, (currentTime - from) / (to - from)) : Number(!this.playlist && i < now)
      step.classList.toggle('is-now', i === now)
      step.style.setProperty('--done', String(done))
    })
  }
}

const films = new Map([...document.querySelectorAll('.stage[data-film]')].map((stage) => [stage, new Film(stage)]))
if (films.size) {
  const onScreen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const film = films.get(target)
        film.visible = isIntersecting
        film.update()
      }
    },
    { rootMargin: '60px' },
  )
  for (const stage of films.keys()) onScreen.observe(stage)
  new MutationObserver(() => {
    for (const film of films.values()) if (film.visible) film.update()
  }).observe(html, { attributes: true, attributeFilter: ['class'] })
}

for (const button of document.querySelectorAll('[data-look]')) {
  button.addEventListener('click', () => {
    for (const other of document.querySelectorAll('[data-look]')) other.setAttribute('aria-pressed', String(other === button))
    for (const view of document.querySelectorAll('[data-look-view]')) view.hidden = view.dataset.lookView !== button.dataset.look
  })
}

const table = document.querySelector('.versus')
for (const button of document.querySelectorAll('[data-tool]')) {
  button.addEventListener('click', () => {
    for (const other of document.querySelectorAll('[data-tool]')) other.setAttribute('aria-pressed', String(other === button))
    table.dataset.shown = button.dataset.tool
  })
}

document.querySelector('[data-all-rows]')?.addEventListener('click', (event) => {
  for (const row of document.querySelectorAll('[data-more]')) row.hidden = false
  event.currentTarget.remove()
})

const dotted = /^#v?(\d+\.\d+\.\d+)$/.exec(location.hash)
if (dotted) {
  const target = document.getElementById(`v${dotted[1].replace(/\./g, '-')}`)
  if (target) {
    history.replaceState(null, '', `#${target.id}`)
    target.scrollIntoView()
  }
}

const DEMO_WIDTH = 1320
for (const demo of document.querySelectorAll('[data-live-demo]')) {
  const frame = demo.querySelector('[data-live-frame]')
  // The demo loads on its own, so the wheel keeps scrolling the page until the visitor clicks into the demo.
  let engaged = false
  frame.addEventListener('pointerleave', () => (engaged = false))
  const passScroll = (win) => {
    win.addEventListener('pointerdown', () => (engaged = true), true)
    win.addEventListener(
      'wheel',
      (event) => {
        if (engaged || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
        event.preventDefault()
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1
        window.scrollBy({ top: event.deltaY * unit, behavior: 'instant' })
      },
      { capture: true, passive: false },
    )
  }
  const start = () => {
    const iframe = document.createElement('iframe')
    iframe.src = frame.dataset.src
    iframe.title = 'PR Sift live demo'
    iframe.allow = 'clipboard-write'
    iframe.style.opacity = '0'
    const reveal = () => (iframe.style.opacity = '1')
    // The review keeps the room of a laptop's window, so nothing in its bars is squeezed.
    new ResizeObserver(([{ contentRect }]) => {
      const scale = contentRect.width < 700 ? 1 : Math.min(1, contentRect.width / DEMO_WIDTH)
      Object.assign(iframe.style, { width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})` })
    }).observe(frame)
    // The stand-in GitHub page and the review's loading state show for a moment first, so the frame waits for the files.
    const reviewShown = () => Boolean(iframe.contentDocument.getElementById('pr-sift-host')?.shadowRoot?.querySelector('main [data-file]'))
    iframe.addEventListener(
      'load',
      () => {
        passScroll(iframe.contentWindow)
        const started = performance.now()
        const wait = () => (reviewShown() || performance.now() - started > 4000 ? reveal() : setTimeout(wait, 50))
        wait()
      },
      { once: true },
    )
    frame.append(iframe)
  }
  new IntersectionObserver(
    (entries, observer) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      // The demo is the heaviest part of the page, so the words, the fonts and the menu come before it.
      const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200))
      if (document.readyState === 'complete') whenIdle()
      else addEventListener('load', whenIdle, { once: true })
    },
    // On a phone only its edge shows at first, and many visitors never scroll to it, so it waits until they do.
    innerWidth < 700 ? { threshold: 0.4 } : { rootMargin: '300px' },
  ).observe(frame)
}
