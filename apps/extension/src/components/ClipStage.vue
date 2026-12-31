<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { Pause, Play } from '@lucide/vue'
import { CLIP_FIELD, clipUrl, stillUrl, WIDE_CLIPS, type ClipId } from '../lib/clips'

const { id, dark, next } = defineProps<{
  id: ClipId
  dark: boolean
  label: string
  /** The clip that likely comes after this one. It is read ahead, so it starts at once. */
  next?: ClipId
}>()
const emit = defineEmits<{ time: [seconds: number, duration: number] }>()

const url = computed(() => clipUrl(id, dark))
const video = useTemplateRef<HTMLVideoElement>('video')
const ready = shallowRef(false)
// No answer from GitHub, or a slow one: a bundled picture stands in until the clip is there.
const late = shallowRef(false)
const failed = shallowRef(false)
const inView = shallowRef(false)
// Whoever asked for less motion starts it themselves.
const paused = shallowRef(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)

function sync() {
  if (!inView.value || paused.value) video.value?.pause()
  else void video.value?.play()?.catch(() => {})
}
// After the picture is drawn: a video that gets its address later than play() stays stopped.
watch([inView, paused], sync, { flush: 'post' })
let ahead: HTMLVideoElement | undefined
function onReady() {
  ready.value = true
  failed.value = false
  sync()
  if (!next || ahead) return
  ahead = document.createElement('video')
  ahead.preload = 'auto'
  ahead.src = clipUrl(next, dark)
}
let timer: ReturnType<typeof setTimeout> | undefined
watch(inView, (shown) => {
  if (shown && !ready.value) timer ??= setTimeout(() => (late.value = true), 2500)
})
// The dark film goes on from where the light one was.
watch(url, async () => {
  const at = video.value?.currentTime ?? 0
  await nextTick()
  if (video.value) video.value.currentTime = at
  sync()
})

const tell = () => video.value && emit('time', video.value.currentTime, video.value.duration || 0)

function seek(seconds: number) {
  if (!video.value) return
  video.value.currentTime = seconds
  paused.value = false
  tell()
}
defineExpose({ seek })

let observer: IntersectionObserver | undefined
onMounted(() => {
  if (!video.value) return
  // Only the one on screen plays, and nothing is read from disk before that.
  observer = new IntersectionObserver(([entry]) => (inView.value = !!entry?.isIntersecting), { rootMargin: '80px' })
  observer.observe(video.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(timer)
  ahead?.removeAttribute('src')
})
</script>

<template>
  <figure class="clip" :data-field="CLIP_FIELD[id]" :data-wide="WIDE_CLIPS.has(id)">
    <div class="clip-frame">
      <img v-if="failed || (late && !ready)" class="clip-still" :src="stillUrl(id, dark)" :alt="label" />
      <span v-else-if="!ready" class="clip-bones" aria-hidden="true" />
      <video
        ref="video"
        :src="inView || ready ? url : undefined"
        :data-ready="ready && !failed"
        :aria-label="label"
        muted
        loop
        playsinline
        preload="auto"
        @loadeddata="onReady"
        @error="failed = true"
        @timeupdate="tell"
      />
    </div>
    <button
      v-if="ready && !failed"
      type="button"
      class="clip-play"
      :data-paused="paused"
      :aria-label="paused ? 'Play' : 'Pause'"
      @click="paused = !paused"
    >
      <component :is="paused ? Play : Pause" />
    </button>
  </figure>
</template>
