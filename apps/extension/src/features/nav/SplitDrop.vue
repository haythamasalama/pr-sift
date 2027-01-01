<script setup lang="ts">
import { halfStyle, type Dragged } from './halves'

/** While a tab is dragged: the half it would take turns grey, and the tab itself goes with the pointer. */
const { dragged } = defineProps<{ dragged: Dragged<unknown> }>()
</script>

<template>
  <div
    v-if="dragged.side"
    :data-drop="dragged.side"
    aria-hidden="true"
    class="pointer-events-none absolute inset-2 z-50 rounded-lg bg-foreground/10 ring-1 ring-foreground/30 ring-inset"
    :style="halfStyle(dragged.side)"
  />
  <div class="pointer-events-none absolute inset-0 z-50" aria-hidden="true">
    <div
      class="absolute mt-2 ml-3 flex h-9 max-w-[300px] items-center gap-2 rounded-lg border border-popover-ring bg-popover px-3 text-[13px] font-medium text-popover-foreground shadow-overlay"
      :style="{ left: `${dragged.spot.value.x}%`, top: `${dragged.spot.value.y}%` }"
    >
      <slot />
    </div>
  </div>
</template>
