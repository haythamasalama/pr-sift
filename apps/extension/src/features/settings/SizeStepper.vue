<script setup lang="ts">
import { computed } from 'vue'
import { Minus, Plus } from '@lucide/vue'
import { TRACK } from '@/components/controls'
import { Button } from '@/components/ui/button'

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
    data-slot="size-stepper"
    :aria-label="label"
    class="flex items-center tabular-nums [--track:var(--well)]"
    :class="TRACK"
  >
    <Button
      variant="ghost"
      class="h-[26px] w-9 rounded-md px-0 text-muted-foreground hover:bg-raised"
      :aria-label="`Smaller ${label.toLowerCase()}`"
      :disabled="at === 0"
      @click="step(-1)"
    >
      <Minus class="size-3.5" />
    </Button>
    <output class="flex-1 text-center text-[13px]" aria-live="polite">{{ model }}{{ unit }}</output>
    <Button
      variant="ghost"
      class="h-[26px] w-9 rounded-md px-0 text-muted-foreground hover:bg-raised"
      :aria-label="`Larger ${label.toLowerCase()}`"
      :disabled="at === stops.length - 1"
      @click="step(1)"
    >
      <Plus class="size-3.5" />
    </Button>
  </div>
</template>
