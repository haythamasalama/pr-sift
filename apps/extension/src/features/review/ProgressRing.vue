<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import { canAnimate, EASE } from '../../lib/motion'

const {
  done,
  total,
  small = false,
} = defineProps<{
  done: number
  total: number
  /** On a review's tab: it fills, but doesn't ask for a look. */
  small?: boolean
}>()

const RADIUS = 10
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const ratio = computed(() => (total ? done / total : 0))
const offset = computed(() => CIRCUMFERENCE * (1 - ratio.value))
const complete = computed(() => total > 0 && done === total)

// The file you mark is far from here, so the ring gives one small beat as it fills: that is what says it counts your files.
const ring = useTemplateRef<SVGSVGElement>('ring')
watch(
  () => [done, total],
  ([now, all], [before, allBefore]) => {
    // Another filter changes both numbers, and that is no step forward.
    if (small || now! <= before! || all !== allBefore || !ring.value || !canAnimate(ring.value)) return
    ring.value.animate([{ scale: 1 }, { scale: 1.18, offset: 0.35 }, { scale: 1 }], { duration: 420, easing: EASE })
  },
)
</script>

<template>
  <svg
    ref="ring"
    viewBox="0 0 26 26"
    fill="none"
    stroke-width="3"
    stroke-linecap="round"
    class="shrink-0"
    :class="small ? 'size-[18px]' : 'size-[22px]'"
    role="img"
    :aria-label="`${done} of ${total} files viewed`"
  >
    <circle cx="13" cy="13" :r="RADIUS" class="stroke-current/15" />
    <circle
      cx="13"
      cy="13"
      :r="RADIUS"
      transform="rotate(-90 13 13)"
      :stroke-dasharray="CIRCUMFERENCE"
      :stroke-dashoffset="offset"
      class="stroke-success-fg transition-[stroke-dashoffset] duration-500 ease-out"
      :class="done ? '' : 'opacity-0'"
    />
    <path
      v-if="complete"
      d="m9 13.4 2.8 2.8 5.4-5.8"
      stroke-width="2.4"
      stroke-linejoin="round"
      class="animate-in stroke-success-fg duration-300 fade-in"
    />
  </svg>
</template>
