<script setup lang="ts">
import type { Pane } from './pane'

const { pane } = defineProps<{ pane: Pane }>()
</script>

<template>
  <div
    role="separator"
    aria-orientation="vertical"
    aria-label="Resize sidebar"
    title="Drag to resize · double-click to reset"
    class="absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 after:bg-emphasis after:opacity-0 after:transition-opacity hover:after:opacity-40"
    :class="pane.dragging.value ? 'after:opacity-60' : ''"
    @pointerdown.prevent="pane.start"
    @dblclick="pane.reset"
  />
</template>
