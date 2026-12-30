<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { Pause, Play } from '@lucide/vue'
import { clipUrl, type ClipField, type ClipId } from '../lib/clips'

const { id, dark, field } = defineProps<{ id: ClipId; dark: boolean; field: ClipField; label: string }>()
const emit = defineEmits<{ time: [seconds: number, duration: number] }>()

const url = computed(() => clipUrl(id, dark))
const video = useTemplateRef<HTMLVideoElement>('video')
const ready = shallowRef(false)
const inView = shallowRef(false)
// Whoever asked for less motion starts it themselves.
const paused = shallowRef(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)

function sync() {
  if (!inView.value || paused.value) video.value?.pause()
  else void video.value?.play()?.catch(() => {})
}
// After the picture is drawn: a video that gets its address later than play() stays stopped.
watch([inView, paused], sync, { flush: 'post' })
function onReady() {
  ready.value = true
  sync()
}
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
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <figure class="clip" :data-field="field">
    <div class="clip-frame">
      <span v-if="!ready" class="clip-bones" aria-hidden="true" />
      <video
        ref="video"
        :src="inView || ready ? url : undefined"
        :data-ready="ready"
        :aria-label="label"
        muted
        loop
        playsinline
        preload="auto"
        @loadeddata="onReady"
        @timeupdate="tell"
      />
    </div>
    <button type="button" class="clip-play" :data-paused="paused" :aria-label="paused ? 'Play' : 'Pause'" @click="paused = !paused">
      <component :is="paused ? Play : Pause" />
    </button>
  </figure>
</template>
