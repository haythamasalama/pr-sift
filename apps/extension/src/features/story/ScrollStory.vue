<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ArrowDown } from '@lucide/vue'
import type { Chapter } from '../news/everything'
import LiveWindow from './LiveWindow.vue'
import PlayedWindow from './PlayedWindow.vue'
import { ease, TURN } from './play'
import { loadScenes, type Scenes } from './scenes'

/** A story told with one window that stays in its place: the page's scroll moves the pointer, and what it presses happens. */
const { chapters, dark } = defineProps<{ chapters: readonly Chapter[]; dark: boolean }>()

const scenes = shallowRef<Scenes>({})
loadScenes().then(
  (loaded) => (scenes.value = loaded),
  () => {},
)

const beats = computed(() => chapters.flatMap((chapter) => chapter.beats.map((beat) => ({ ...beat, chapter }))))
const acts = computed(() => beats.value.flatMap((beat, b) => beat.acts.map((act) => ({ ...act, beat: b, chapter: beat.chapter }))))

// The windows of the first picture, in parts of the screen from its middle. They come together into the one of the story.
const PILE = [
  { scene: 'list', address: 'github.com/acme/storefront/pulls', x: -0.43, y: -0.16, turn: -9, size: 0.44, depth: 26 },
  { scene: 'who', address: 'github.com/acme/storefront/pull/482', x: 0.44, y: -0.2, turn: 8, size: 0.46, depth: 34 },
  {
    scene: 'differs',
    address: 'github.com/acme/storefront/blob/main/app/Cart/GuestCart.php',
    x: -0.4,
    y: 0.42,
    turn: 7,
    size: 0.5,
    depth: 18,
  },
  { scene: 'reviews', address: 'github.com/acme/storefront/pull/482', x: 0.41, y: 0.44, turn: -6, size: 0.48, depth: 22 },
]
const FIRST = { x: 0, y: 0.43, turn: -1.5, size: 0.6 }

/** The height of one act, in screens, and how many acts long the coming together is. */
const ACT = 0.46
const GATHER = 2.2
const length = computed(() => GATHER + acts.value.length)

const root = useTemplateRef<HTMLElement>('root')
const stage = useTemplateRef<HTMLElement>('stage')
const frame = useTemplateRef<HTMLElement>('frame')
const player = useTemplateRef<InstanceType<typeof PlayedWindow>>('player')
const pile = useTemplateRef<HTMLElement[]>('pile')
const hero = useTemplateRef<HTMLElement>('hero')
const flood = useTemplateRef<HTMLElement>('flood')

const gathered = shallowRef(false)
// What a press brought is read with its own words. The next ones come when the pointer moves on.
const beat = shallowRef(0)
const told = computed(() => beats.value[beat.value]!)
// The ground turns to the color of the next part from the place that was pressed.
const ground = shallowRef('')
const coming = shallowRef('')

const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const mouse = { x: 0, y: 0 }
let time = -GATHER
let goal = -GATHER
let raf = 0
let before = 0

function draw() {
  const box = stage.value
  if (!box || !frame.value || !player.value) return
  const { clientWidth: w, clientHeight: h } = box
  const g = Math.min(1, Math.max(0, 1 + time / GATHER))
  const come = ease(Math.min(1, g / 0.92))
  const left = 1 - come
  const place = (el: HTMLElement, from: { x: number; y: number; turn: number; size: number }, depth = 10) => {
    const x = from.x * w + mouse.x * depth
    const y = from.y * h + mouse.y * depth
    el.style.transform = left
      ? `translate(${x * left}px, ${y * left}px) rotate(${from.turn * left}deg) scale(${from.size + (1 - from.size) * come})`
      : ''
  }

  // On a narrow screen the window is wider than the page, and slides so that the pointer stays in view.
  place(frame.value, FIRST)
  for (const [i, el] of (pile.value ?? []).entries()) {
    place(el, PILE[i]!, PILE[i]!.depth)
    el.style.opacity = String(Math.min(1, Math.max(0, (0.98 - g) / 0.2)))
    el.style.visibility = g >= 0.98 ? 'hidden' : ''
  }
  if (hero.value) {
    const out = Math.min(1, g / 0.42)
    hero.value.style.opacity = String(1 - out ** 1.6)
    hero.value.style.transform = `translateY(${-out * h * 0.16}px)`
    hero.value.style.visibility = out === 1 ? 'hidden' : ''
  }
  gathered.value = g > 0.9

  const at = player.value.show(time, Math.min(1, Math.max(0, (g - 0.86) / 0.12)))
  beat.value = acts.value[time - at.act > 0.05 || !at.act ? at.act : at.act - 1]!.beat

  const wide = frame.value.offsetWidth
  const pan = wide > w - 24 ? Math.min(12, Math.max(w - wide - 12, w / 2 - at.x)) - frame.value.offsetLeft : 0
  if (pan && come === 1) frame.value.style.transform = `translateX(${pan}px)`

  // The color of the first part spreads where the windows meet, and each next one from the press that opens it.
  const here = acts.value[at.act]!.chapter
  const last = acts.value[at.act - 1]?.chapter
  let spread = 0
  let [ox, oy] = [w / 2, h * 0.62]
  if (time < 0) {
    ground.value = ''
    coming.value = here.field
    spread = ease(Math.min(1, Math.max(0, (g - 0.42) / 0.5)))
  } else if (last && last !== here) {
    ground.value = last.field
    coming.value = here.field
    spread = ease(Math.min(1, Math.max(0, (time - at.act - TURN + 0.06) / (1 - TURN))))
    ox = frame.value.offsetLeft + pan + at.to.x
    oy = frame.value.offsetTop + at.to.y
  } else {
    ground.value = here.field
    coming.value = ''
  }
  if (flood.value)
    flood.value.style.clipPath = `circle(${spread * Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) * 1.02}px at ${ox}px ${oy}px)`
}

function tick(stamp: number) {
  const step = Math.min(64, stamp - before || 16)
  before = stamp
  // It follows the scroll a little behind, so a wheel's jumps turn into one movement.
  time = calm ? goal : time + (goal - time) * (1 - Math.exp(-step / 90))
  if (Math.abs(goal - time) < 0.0015) time = goal
  draw()
  raf = time === goal ? 0 : requestAnimationFrame(tick)
}
function wake() {
  if (raf) return
  before = performance.now()
  raf = requestAnimationFrame(tick)
}
function onScroll() {
  if (!root.value) return
  const box = root.value.getBoundingClientRect()
  const unit = window.innerHeight * ACT
  goal = Math.min(acts.value.length - 0.001, -box.top / unit - GATHER)
  if (Math.abs(goal - time) > 6) time = goal + Math.sign(time - goal)
  wake()
}
function onMouse(event: PointerEvent) {
  if (calm || event.pointerType !== 'mouse' || goal > -0.05) return
  mouse.x = event.clientX / window.innerWidth - 0.5
  mouse.y = event.clientY / window.innerHeight - 0.5
  draw()
}

/** Where on the page an act starts, a little in, so its words stand there. */
function goTo(index: number, smooth = true) {
  if (!root.value) return
  const top = window.scrollY + root.value.getBoundingClientRect().top
  window.scrollTo({ top: top + (GATHER + index + 0.06) * window.innerHeight * ACT, behavior: smooth && !calm ? 'smooth' : 'auto' })
}
const startOf = (chapter: Chapter) => acts.value.findIndex((one) => one.chapter === chapter)
/** For a button outside that leads to one part. */
defineExpose({ open: (id: string) => goTo(acts.value.findIndex((one) => one.chapter.id === id)) })
const onward = () => goTo(goal < 0 ? 0 : Math.floor(goal) + 1)

watch(scenes, () => requestAnimationFrame(draw))
onMounted(() => {
  onScroll()
  time = goal
  draw()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <section ref="root" class="story" :style="{ height: `calc(100vh + ${length * ACT * 100}vh)` }">
    <div ref="stage" class="story-stage" @pointermove="onMouse">
      <div class="story-ground" :data-field="ground || undefined" />
      <div ref="flood" class="story-ground story-flood" :data-field="coming || undefined" />

      <header ref="hero" class="story-hero">
        <slot />
        <p class="story-hint">Scroll, and it plays <ArrowDown aria-hidden="true" /></p>
      </header>

      <div v-for="(card, i) in PILE" :key="card.scene" ref="pile" class="story-frame story-card" :style="{ '--n': i }" aria-hidden="true">
        <LiveWindow v-if="!gathered" :scene="scenes[card.scene]" :dark="dark" :address="card.address" />
      </div>

      <div class="story-say" :data-on="gathered">
        <div v-for="(one, b) in beats" :key="one.say" :data-at="b === beat ? 'now' : b < beat ? 'before' : 'after'">
          <h2>{{ one.say }}</h2>
          <p>{{ one.more }}</p>
        </div>
      </div>

      <div ref="frame" class="story-frame story-main" :style="{ '--n': PILE.length }" @click="onward">
        <PlayedWindow ref="player" :acts="acts" :scenes="scenes" :dark="dark" />
      </div>

      <nav class="story-parts" aria-label="Parts" :data-on="gathered">
        <button
          v-for="chapter in chapters"
          :key="chapter.id"
          type="button"
          :aria-current="told.chapter === chapter ? 'true' : undefined"
          @click="goTo(startOf(chapter))"
        >
          {{ chapter.name }}<i v-if="chapter.fresh" role="img" aria-label="New" />
        </button>
        <slot name="parts" />
      </nav>
    </div>
  </section>
</template>
