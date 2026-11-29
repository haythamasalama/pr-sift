<script setup lang="ts">
import { computed } from 'vue'
import { Minus, Plus } from '@lucide/vue'

// A size that moves one stop at a time with − and +, the value in between.
const { stops, unit, label } = defineProps<{ stops: number[]; unit: string; label: string }>()
const model = defineModel<number>({ required: true })

const at = computed(() => {
  const exact = stops.indexOf(model.value)
  if (exact >= 0) return exact
  return stops.reduce((best, v, i) => (Math.abs(v - model.value) < Math.abs(stops[best]! - model.value) ? i : best), 0)
})
const step = (by: number) => {
  const next = stops[at.value + by]
  if (next !== undefined) model.value = next
}
</script>

<template>
  <div
    role="group"
    :aria-label="label"
    class="flex h-8 w-60 items-center overflow-hidden rounded-md border bg-background text-sm tabular-nums"
  >
    <button
      type="button"
      class="flex h-full w-9 items-center justify-center border-r text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent disabled:pointer-events-none disabled:opacity-40"
      :aria-label="`Smaller ${label.toLowerCase()}`"
      :disabled="at === 0"
      @click="step(-1)"
    >
      <Minus class="size-3.5" />
    </button>
    <output class="flex-1 text-center" aria-live="polite">{{ model }}{{ unit }}</output>
    <button
      type="button"
      class="flex h-full w-9 items-center justify-center border-l text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent disabled:pointer-events-none disabled:opacity-40"
      :aria-label="`Larger ${label.toLowerCase()}`"
      :disabled="at === stops.length - 1"
      @click="step(1)"
    >
      <Plus class="size-3.5" />
    </button>
  </div>
</template>
