// Plays a story: the window stays in place, and scrolling moves the pointer, presses, and brings the next screen.
import { STORIES, THEME_LENGTH } from './shots.js'

const SCREENS = { new: () => import('./screens.json'), review: () => import('./review.json') }
const html = document.documentElement
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches
const WIDTH = 1180
// Where the three windows wait: across from the middle of the screen, down from the headline, and how far each is turned.
const GATHER = {
  wide: [
    [-0.32, 0.06, -6],
    [0.012, 0.09, 2],
    [0.325, 0.065, 6],
  ],
  small: [
    [-0.13, 0.06, -6],
    [0.13, 0.19, 5],
    [-0.04, 0.33, -2],
  ],
}
const clamp = (value, from = 0, to = 1) => Math.min(to, Math.max(from, value))
const mix = (a, b, t) => a + (b - a) * t
const soft = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const out = (t) => 1 - (1 - t) ** 3

class Story {
  constructor(section) {
    this.section = section
    this.name = section.dataset.story
    const { opening, shots, places } = STORIES[this.name]
    this.openingLength = opening
    this.places = places
    this.stage = section.querySelector('.story-stage')
    this.opening = section.querySelector('.story-opening')
    this.window = section.querySelector('.story-window')
    this.view = section.querySelector('.window-view')
    this.holder = section.querySelector('.story-screens')
    this.pointer = section.querySelector('.story-pointer')
    this.ring = section.querySelector('.story-press')
    this.address = section.querySelector('.story-window .window-bar span')
    this.next = section.querySelector('.story-ground.is-next')
    this.loose = [...section.querySelectorAll('.gh')]
    this.chapters = [...section.querySelectorAll('.chapter')]
    this.names = [...section.querySelectorAll('[data-look]')]
    this.screens = new Map()

    let start = opening
    this.shots = shots.map((shot) => {
      const from = start
      start += shot.length
      return { ...shot, from, to: start }
    })
    this.themesFrom = start
    this.total = start + this.names.length * THEME_LENGTH

    this.now = undefined
    this.names.forEach((name, index) =>
      name.addEventListener('click', () => {
        this.picked = undefined
        const top = this.top + (this.themesFrom + (index + 0.5) * THEME_LENGTH) * innerHeight
        scrollTo({ top, behavior: 'instant' })
        this.at = undefined
        this.draw()
      }),
    )
    for (const [index, name] of this.names.entries()) {
      name.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && this.wear((this.picked = index)))
      name.addEventListener('pointerleave', () => {
        this.picked = undefined
        this.draw()
      })
    }
    section.querySelectorAll('.chapter ol').forEach((list) =>
      list.addEventListener('click', (event) => {
        const step = [...list.children].indexOf(event.target.closest('li'))
        const shot = this.shots.find((one) => one.chapter === list.parentElement.dataset.chapter && one.step === step)
        if (shot) scrollTo({ top: this.top + (shot.from + 0.05) * innerHeight, behavior: 'smooth' })
      }),
    )

    new ResizeObserver(() => this.measure()).observe(this.stage)
    new IntersectionObserver(
      ([entry]) => {
        this.near = entry.isIntersecting
        if (this.near) this.load()
        this.run()
      },
      { rootMargin: '100% 0px' },
    ).observe(section)
    addEventListener('scroll', () => this.run(), { passive: true })
    new MutationObserver(() => {
      this.fade?.cancel()
      this.fade = this.worn = undefined
      const host = this.front ?? this.screens.get(this.shown)
      if (host) this.dress(host)
      this.draw()
    }).observe(html, { attributes: true, attributeFilter: ['class'] })
  }

  async load() {
    if (this.loading) return
    this.loading = true
    const [{ default: screens }, { default: styles }] = await Promise.all([SCREENS[this.name](), import('./window.css?raw')])
    this.styles = new CSSStyleSheet()
    // A screen that comes in is whole from its first frame: no part of it waits to be drawn.
    this.styles.replaceSync(`${styles}.ps-root * { content-visibility: visible !important }`)
    for (const shot of this.shots) shot.spot = screens.points[shot.then ?? shot.screen]?.[shot.press] ?? this.places[shot.press]
    this.source = (name) => screens.scenes[name].map((index) => screens.words[index]).join('')
    this.section.querySelector('.bones').hidden = true
    this.shown = undefined
    this.draw()
  }

  // Each screen is the extension's own markup in a root of its own, built the first time it is near.
  screen(name, key = name) {
    if (!this.screens.has(key)) {
      const host = document.createElement('div')
      host.inert = true
      const root = host.attachShadow({ mode: 'open' })
      root.adoptedStyleSheets = [this.styles]
      root.innerHTML = this.source(name)
      this.holder.append(host)
      for (const box of root.querySelectorAll('[data-top]')) box.scrollTop = Number(box.dataset.top)
      this.screens.set(key, host)
      this.dress(host)
    }
    return this.screens.get(key)
  }

  dress(host) {
    const dark = html.classList.contains('dark')
    for (const box of host.shadowRoot.querySelectorAll('.ps-root')) {
      box.classList.toggle('dark', dark)
      box.dataset.style = this.look ?? 'prsift'
      box.dataset.code = dark ? 'github-dark' : 'github-light'
    }
  }

  show(name) {
    if (!this.source || this.shown === name) return
    const host = this.screen(name)
    this.dress(host)
    for (const other of this.screens.values()) other.style.contentVisibility = other === host ? '' : 'hidden'
    this.shown = name
  }

  measure() {
    const stage = this.stage.getBoundingClientRect()
    const view = this.view
    let x = 0
    let y = 0
    for (let box = view; box && box !== this.stage; box = box.offsetParent) {
      x += box.offsetLeft
      y += box.offsetTop
    }
    this.scale = view.clientWidth / WIDTH
    this.place = { x, y, width: view.clientWidth, height: view.clientHeight }
    this.size = { width: stage.width, height: stage.height }
    const headline = this.opening?.lastElementChild
    if (headline) this.under = headline.offsetTop + headline.offsetHeight
    this.top = this.section.getBoundingClientRect().top + scrollY
    this.reach = Math.hypot(stage.width, stage.height)
    this.holder.style.setProperty('--scale', this.scale)
    this.draw()
  }

  run() {
    if (this.running || !this.near) return
    this.running = true
    const frame = () => {
      this.top = this.section.getBoundingClientRect().top + scrollY
      const goal = clamp((scrollY - this.top) / innerHeight, -0.2, this.total)
      // A wheel moves in steps: the story catches up with it instead of jumping.
      this.at = this.at === undefined || CALM || Math.abs(goal - this.at) > 2.5 ? goal : mix(this.at, goal, 0.16)
      if (Math.abs(goal - this.at) < 0.0006) this.at = goal
      this.draw()
      this.running = this.at !== goal && this.near
      if (this.running) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }

  draw() {
    if (!this.place) return
    this.at ??= clamp((scrollY - this.top) / innerHeight, -0.2, this.total)
    const t = Math.max(0, this.at)
    if (this.opening) this.gather(clamp(t / this.openingLength))
    if (this.names.length && t >= this.themesFrom) this.themes(t)
    else this.shot(t)
  }

  // Three GitHub windows come together: the one with the code grows into the one window, and the others go into its tabs.
  gather(p) {
    const { place, size, scale } = this
    const [code, ...rest] = this.loose
    const width = code.offsetWidth
    const from = GATHER[size.width < 1000 ? 'small' : 'wide'].map(([x, y, turn]) => ({
      x: x * size.width,
      y: this.under + (y - 0.5) * size.height,
      turn,
    }))
    const move = (box, start, end, go, lift) => {
      const rise = -Math.sin(go * Math.PI) * size.height * lift
      box.style.transform = `translate(${mix(start.x, end.x, go)}px, ${mix(start.y, end.y, go) + rise}px) rotate(${start.turn * (1 - go)}deg) scale(${mix(1, end.width / width, go)})`
    }
    const grow = soft(clamp((p - 0.1) / 0.62))
    const bar = this.view.offsetTop
    move(code, from[0], { x: place.x + (place.width - size.width) / 2, y: place.y - bar - size.height / 2, width: place.width }, grow, 0)
    // What it held goes first, so an empty window turns into ours and two texts never cross.
    code.style.setProperty('--full', String(1 - clamp((grow - 0.62) / 0.24)))
    const shown = clamp((grow - 0.88) / 0.1)
    code.style.opacity = String(1 - clamp((shown - 0.5) * 2))
    code.style.visibility = shown === 1 ? 'hidden' : 'visible'
    this.window.style.opacity = String(Math.min(1, shown * 2))
    this.window.style.visibility = shown ? 'visible' : 'hidden'
    rest.forEach((box, i) => {
      const go = soft(clamp((p - 0.36 - i * 0.1) / 0.5))
      move(
        box,
        from[i + 1],
        { x: place.x + 325 * scale - size.width / 2, y: place.y + 12 * scale - size.height / 2, width: 150 * scale },
        go,
        0.07,
      )
      box.style.opacity = String(1 - clamp((go - 0.88) / 0.12))
      box.style.visibility = go === 1 ? 'hidden' : 'visible'
    })
    const away = soft(clamp((p - 0.06) / 0.46))
    this.opening.style.transform = `translateY(${-away * size.height * 0.3}px)`
    this.opening.style.opacity = String(1 - clamp((p - 0.14) / 0.24))
    this.opening.style.visibility = p > 0.4 ? 'hidden' : 'visible'
  }

  // A whole screen of a colour is a lot in the dark, so there it is held back.
  field(chapter) {
    const colour = `var(--${this.chapters[chapter]?.dataset.field ?? 'sand'})`
    return html.classList.contains('dark') ? `color-mix(in oklab, ${colour} 58%, #18191b)` : colour
  }

  ground(field, last, amount, spot) {
    this.section.style.setProperty('--ground', last)
    this.section.style.setProperty('--ground-next', field)
    this.next.style.setProperty('--cx', `${this.place.x + spot[0] * this.scale}px`)
    this.next.style.setProperty('--cy', `${this.place.y + spot[1] * this.scale}px`)
    this.next.style.setProperty('--r', `${amount * this.reach}px`)
  }

  shot(t) {
    const starts = this.openingLength
    let index = this.shots.findLastIndex((shot) => t >= shot.from)
    const opening = index < 0
    if (opening) index = 0
    const shot = this.shots[index]
    const before = this.shots[index - 1]
    const p = clamp((t - shot.from) / shot.length)
    this.wear(undefined)
    if (shot.type) this.type(shot, clamp((p - 0.06) / 0.4))
    else {
      if (this.typed) this.typed.value = ''
      this.typed = undefined
      this.show(shot.screen)
    }
    this.address.textContent = shot.address ?? 'github.com/acme/storefront'

    const first = this.shots.find((one) => one.chapter === shot.chapter)
    const chapter = this.chapters.findIndex((one) => one.dataset.chapter === shot.chapter)
    const pressed = this.shots[this.shots.indexOf(first) - 1]?.spot ?? [590, 350]
    const spread = CALM || !first.from ? 1 : soft(clamp((t - first.from) / 0.42))
    this.ground(this.field(chapter), this.field(chapter - 1), spread, pressed)
    // White words come once the purple has reached them.
    const under = this.chapters[spread > 0.55 ? chapter : chapter - 1]
    this.section.classList.toggle('is-white', under?.dataset.field === 'purple')
    this.section.dataset.at = shot.chapter
    this.mark(opening && t < starts * 0.78 ? -1 : chapter, opening ? -1 : shot.step)

    // The pointer rests, goes to its place, and presses at the very end.
    const start = before?.spot ?? [760, 520]
    const end = shot.spot ?? start
    const go = soft(clamp(shot.type ? (p - 0.5) / 0.34 : (p - 0.24) / 0.56))
    let hold = shot.look || !shot.spot ? 0 : Math.sin(clamp((p - 0.84) / 0.16) * Math.PI)
    // What is taken stays held until it is let go on the next screen.
    if (this.shots[index + 1]?.carry) hold = clamp((p - 0.84) / 0.08)
    if (shot.carry) hold = 1 - clamp((p - 0.9) / 0.1)
    const x = mix(start[0], end[0], go) * this.scale
    const y = mix(start[1], end[1], go) * this.scale
    this.pointer.style.transform = `translate(${x}px, ${y}px) scale(${mix(1, 0.82, hold)})`
    this.pointer.style.opacity = String(opening ? 0 : starts ? clamp((t - starts) / 0.06) : 1)
    if (shot.carry) this.carry(shot, [mix(start[0], end[0], go), mix(start[1], end[1], go)], go)
    const ripple = clamp((t - shot.from) / 0.16)
    this.ring.style.transform = `translate(${start[0] * this.scale}px, ${start[1] * this.scale}px) scale(${mix(0.3, 1.5, out(ripple))})`
    this.ring.style.opacity = String(before?.spot && !before.look && !shot.carry && ripple < 1 ? 0.2 * (1 - ripple) : 0)
  }

  // What is carried was taken where it is let go, so until then it stands as far from there as the pointer does.
  carry({ spot }, [x, y], go) {
    const root = this.screens.get(this.shown)?.shadowRoot
    const held = root?.querySelector('[data-carried]')
    const half = root?.querySelector('[data-drop]')
    if (held) held.style.transform = `translate(${x - spot[0]}px, ${y - spot[1]}px)`
    if (half) half.style.opacity = String(clamp((go - 0.45) / 0.15))
  }

  // The words of a search or a note come one letter at a time, and go again on the way back.
  type({ screen, then, type: [kind, text] }, amount) {
    const letters = Math.floor(amount * text.length)
    if (then && letters === text.length) return this.show(then)
    this.show(screen)
    const box = this.screens.get(screen)?.shadowRoot.querySelector(kind)
    if (box) box.value = text.slice(0, letters)
    this.typed = kind === 'input' ? box : undefined
  }

  mark(chapter, step) {
    const key = `${chapter}/${step}`
    if (this.marked === key) return
    this.marked = key
    this.chapters.forEach((one, i) => {
      one.classList.toggle('is-now', i === chapter)
      one.classList.toggle('is-past', i < chapter)
      one.querySelectorAll('li').forEach((li, k) => li.classList.toggle('is-now', i === chapter && k === step))
    })
  }

  themes(t) {
    const last = this.shots.at(-1)
    const index = this.picked ?? clamp(Math.floor((t - this.themesFrom) / THEME_LENGTH), 0, this.names.length - 1)
    this.show(last.screen)
    this.address.textContent = 'github.com/acme/storefront/pull/482/files'
    this.wear(index)
    this.section.dataset.at = 'themes'
    this.mark(this.chapters.length - 1, -1)
    this.ground(
      this.tone,
      this.field(this.chapters.length - 2),
      CALM ? 1 : soft(clamp((t - this.themesFrom) / 0.16)),
      last.spot ?? [590, 350],
    )
    this.pointer.style.opacity = '0'
    this.ring.style.opacity = '0'
  }

  // The window and the ground behind it take the colours of a theme. A second copy of the screen
  // comes in over the first, so one look melts into the next and nothing cuts.
  wear(index) {
    if (this.named !== index) {
      this.named = index
      this.names.forEach((name, i) => name.setAttribute('aria-pressed', String(i === (index ?? 0))))
    }
    if (this.worn === index || (this.fade && index !== undefined)) return
    const first = this.worn === undefined
    this.worn = index
    this.look = index === undefined ? undefined : this.names[index].dataset.look
    let host = this.front ?? this.screens.get(this.shown)
    if (index === undefined) {
      this.fade?.cancel()
      this.fade = this.front = undefined
      host = this.screens.get(this.shown)
      for (const other of this.screens.values()) other.style.contentVisibility = other === host ? '' : 'hidden'
      if (host) this.dress(host)
    } else if (host && !first && !CALM) {
      const under = host
      const own = this.screens.get(this.shown)
      host = under === own ? this.screen(this.shown, 'copy') : own
      this.dress(host)
      under.style.zIndex = '0'
      host.style.zIndex = '1'
      host.style.contentVisibility = ''
      this.front = host
      this.fade = host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease' })
      this.fade.onfinish = () => {
        this.fade = undefined
        under.style.contentVisibility = 'hidden'
        this.draw()
      }
    } else if (host) this.dress(host)
    const root = index === undefined ? undefined : host?.shadowRoot.querySelector('.ps-root')
    if (!root) {
      this.section.style.removeProperty('--ink-on')
      return
    }
    const read = (name) => getComputedStyle(root).getPropertyValue(name).trim()
    // The two without a colour of their own stay pale.
    const amount = ['prsift', 'mono'].includes(this.look) ? 7 : 25
    this.tone = `color-mix(in oklab, ${read('--primary')} ${amount}%, ${read('--toolbar')})`
    this.section.style.setProperty('--ink-on', read('--foreground'))
    this.section.style.setProperty('--ground-next', this.tone)
  }
}

for (const section of document.querySelectorAll('[data-story]')) new Story(section)
