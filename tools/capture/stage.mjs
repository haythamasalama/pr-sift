// What films.mjs and pull-list.mjs film with: a pointer, animations moved by hand and one screenshot a frame.
import { execFileSync } from 'node:child_process'
import ffmpeg from 'ffmpeg-static'
import { chromium } from 'playwright'

export const FPS = 30
/** PR_SIFT_CHROMIUM is the path of a browser to use in place of Playwright's own. */
export const launch = () => chromium.launch({ executablePath: process.env.PR_SIFT_CHROMIUM })
export const run = (...args) => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args])

export function cursor() {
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
export function step(ms) {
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

export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Films whatever `camera.page` is. `go` and `click` take a locator or an [x, y] point. */
export function filmer(dir, at) {
  let frame = 0
  const marks = []
  const camera = {
    page: null,
    get at() {
      return at
    },
    get seconds() {
      return frame / FPS
    },
    marks,
    mark: (text) => marks.push({ text, at: frame / FPS }),
    async place() {
      await camera.page.mouse.move(at.x, at.y)
      await camera.page.evaluate(({ x, y }) => {
        const dot = document.getElementById('demo-cursor')
        if (dot) dot.style.transform = `translate(${x}px, ${y}px)`
        const key = document.getElementById('demo-key')
        if (key) key.style.transform = `translate(${x + 20}px, ${y + 16}px)`
      }, at)
    },
    async draw() {
      await camera.page.evaluate(step, 1000 / FPS)
      const path = `${dir}/${String(frame++).padStart(4, '0')}.jpg`
      await camera.page.screenshot({ path, type: 'jpeg', quality: 96, animations: 'allow', caret: 'initial' })
    },
    async hold(seconds) {
      for (let i = 0; i < Math.round(seconds * FPS); i++) await camera.draw()
    },
    async go(target, seconds = 0.7) {
      let to = { x: target[0], y: target[1] }
      if (!Array.isArray(target)) {
        const box = await target.boundingBox()
        if (!box) throw new Error(`Nothing to point at: ${target}`)
        to = { x: box.x + Math.min(box.width / 2, 120), y: box.y + box.height / 2 }
      }
      const from = at
      const frames = Math.round(seconds * FPS)
      for (let i = 1; i <= frames; i++) {
        const k = ease(i / frames)
        at = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
        await camera.place()
        await camera.draw()
      }
    },
    async click(target, seconds) {
      await camera.go(target, seconds)
      await camera.page.mouse.down()
      await camera.draw()
      await camera.draw()
      await camera.page.mouse.up()
      await camera.draw()
    },
  }
  return camera
}

/** The site's film format: sharp interface text, right colours and a quick start. */
export function encode(dir, file) {
  // prettier-ignore
  run(
    '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`,
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709', '-c:v', 'libx264', '-crf', '19', '-tune', 'animation', '-g', '45',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', file,
  )
}

export const report = (name, camera) =>
  console.log(`${name}: ${camera.seconds.toFixed(1)}s (${camera.marks.map(({ text, at }) => `${at.toFixed(1)} ${text}`).join(', ')})`)
