<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { EASE } from '../../lib/motion'

const { target } = defineProps<{
  /** Where the review shows what to do next: the moment closes into it. */
  target: () => Element | null | undefined
}>()
const emit = defineEmits<{ done: [] }>()

const FALLING = [
  'package-lock.json',
  'icon.svg',
  'schema.snap',
  'pnpm-lock.yaml',
  'dist/app.js',
  'logo.png',
  'styles.min.css',
  'ar.json',
  'bundle.map',
  'fixtures.json',
  'types.d.ts',
  'CHANGELOG.md',
  'en.json',
  'poetry.lock',
]
const STAYING = ['checkout.ts', 'cart.py', 'Order.php']
const HOLD_MS = 1720
const CLOSE_MS = 460

const root = useTemplateRef<HTMLElement>('root')
let timer = 0
let closing = false

const at = (x: number, y: number, scale: number, turn = 0) =>
  `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale})`

function play(el: HTMLElement) {
  const names = [...el.querySelectorAll<HTMLElement>('[data-name]')]
  const above = -(el.clientHeight / 2 + 40)
  FALLING.forEach((_, i) => {
    const x = (((i * 5) % FALLING.length) - FALLING.length / 2 + 0.5) * 62
    names[i]!.animate(
      [
        { transform: at(x, above, 1, x / 40), opacity: 1 },
        { transform: at(x * 0.55, -170, 1, x / 60), opacity: 1, offset: 0.62 },
        { transform: at(0, -34, 0.35), opacity: 0 },
      ],
      { duration: 760, delay: i * 42, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'both' },
    )
  })
  STAYING.forEach((_, i) => {
    names[FALLING.length + i]!.animate(
      [
        { transform: at(0, 40, 0.35), opacity: 0 },
        { transform: at((i - 1) * 124, 142, 1), opacity: 1 },
      ],
      { duration: 420, delay: 900 + i * 90, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'both' },
    )
  })
}

function close() {
  const el = root.value
  if (closing || !el) return
  closing = true
  clearTimeout(timer)
  const box = el.getBoundingClientRect()
  const to = target()?.getBoundingClientRect()
  // The interface size setting zooms PR Sift, and a clip path is measured before that zoom.
  const zoom = box.width / el.offsetWidth || 1
  const x = (to ? to.left + to.width / 2 : box.width / 2) / zoom
  const y = (to ? to.top + to.height / 2 : 0) / zoom
  const far = Math.hypot(Math.max(x, el.offsetWidth - x), Math.max(y, el.offsetHeight - y))
  const animation = el.animate([{ clipPath: `circle(${far}px at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)` }], {
    duration: CLOSE_MS,
    easing: EASE,
    fill: 'forwards',
  })
  animation.onfinish = () => emit('done')
}

function onKey(event: KeyboardEvent) {
  event.stopImmediatePropagation()
  event.preventDefault()
  close()
}

onMounted(() => {
  play(root.value!)
  timer = window.setTimeout(close, HOLD_MS)
  window.addEventListener('keydown', onKey, true)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('keydown', onKey, true)
})
</script>

<template>
  <div ref="root" class="opening-moment" aria-hidden="true" @click="close">
    <span v-for="name in FALLING" :key="name" data-name>{{ name }}</span>
    <span v-for="name in STAYING" :key="name" data-name class="opening-stays">{{ name }}</span>
    <svg viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round" stroke-width="6.5">
      <path d="M22 28h56L57 53v20l-14-7V53L22 28Z" />
    </svg>
  </div>
</template>
