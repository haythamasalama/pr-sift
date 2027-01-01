<script setup lang="ts">
import type { Dragged } from './halves'

/** While a tab is dragged: the half it would take turns grey, and the tab itself goes with the pointer. */
const { dragged, at } = defineProps<{ dragged: Dragged<unknown>; at: number }>()
</script>

<template>
  <div class="pointer-events-none absolute inset-0 z-50" aria-hidden="true">
    <div
      v-if="dragged.side"
      :data-drop="dragged.side"
      class="absolute inset-y-2 rounded-lg bg-foreground/10 ring-1 ring-foreground/30 ring-inset"
      :style="dragged.side === 'left' ? { left: '8px', right: `calc(${100 - at}% + 8px)` } : { left: `calc(${at}% + 8px)`, right: '8px' }"
    />
    <div
      class="absolute mt-2 ml-3 flex h-9 max-w-[300px] items-center gap-2 rounded-lg border border-popover-ring bg-popover px-3 text-[13px] font-medium text-popover-foreground shadow-overlay"
      :style="{ left: `${dragged.x}%`, top: `${dragged.y}%` }"
    >
      <slot />
    </div>
  </div>
</template>
