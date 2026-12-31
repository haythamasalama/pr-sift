<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { Pause, Play } from '@lucide/vue'
import type { Act } from '../story/play'
import PlayedWindow from '../story/PlayedWindow.vue'
import { loadScenes, type Scenes } from '../story/scenes'
import { ACT_SECONDS } from './steps'

/** Real screens of PR Sift that play like a film: the same events and the same button as one. */
const { acts, dark } = defineProps<{ acts: readonly Act[]; dark: boolean; label: string }>()
const emit = defineEmits<{ time: [seconds: number, duration: number] }>()

const scenes = shallowRef<Scenes>({})
loadScenes().then(
  (loaded) => (scenes.value = loaded),
  () => {},
)

const player = useTemplateRef<InstanceType<typeof PlayedWindow>>('player')
// Whoever asked for less motion starts it themselves.
const paused = shallowRef(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
const duration = acts.length * ACT_SECONDS
let seconds = 0
let before = 0
let raf = 0

function draw() {
  player.value?.show(seconds / ACT_SECONDS)
  emit('time', seconds, duration)
}
function tick(stamp: number) {
  // A tab that was away goes on from where it stopped.
  seconds = (seconds + Math.min(100, stamp - before) / 1000) % duration
  before = stamp
  draw()
  raf = requestAnimationFrame(tick)
}
function sync() {
  cancelAnimationFrame(raf)
  if (paused.value || !scenes.value[acts[0]!.scene]) return
  before = performance.now()
  raf = requestAnimationFrame(tick)
}
watch([paused, scenes], sync, { flush: 'post' })
onMounted(() => {
  draw()
  sync()
})
onBeforeUnmount(() => cancelAnimationFrame(raf))

function seek(to: number) {
  seconds = to
  paused.value = false
  draw()
}
defineExpose({ seek })
</script>

<template>
  <figure class="clip code-play">
    <div role="img" :aria-label="label">
      <PlayedWindow ref="player" :acts="acts" :scenes="scenes" :dark="dark" />
    </div>
    <button type="button" class="clip-play" :data-paused="paused" :aria-label="paused ? 'Play' : 'Pause'" @click="paused = !paused">
      <component :is="paused ? Play : Pause" />
    </button>
  </figure>
</template>
