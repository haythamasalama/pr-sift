<script setup lang="ts">
import { keepBoth } from './halves'

/** The line between two halves, which share the element it stands in. */
const at = defineModel<number>({ required: true })

function start(event: PointerEvent) {
  const line = event.currentTarget as HTMLElement
  const box = line.parentElement!.getBoundingClientRect()
  line.setPointerCapture(event.pointerId)
  const move = (e: PointerEvent) => box.width && (at.value = keepBoth(((e.clientX - box.left) / box.width) * 100))
  const stop = () => {
    line.removeEventListener('pointermove', move)
    line.removeEventListener('pointerup', stop)
    line.removeEventListener('pointercancel', stop)
  }
  line.addEventListener('pointermove', move)
  line.addEventListener('pointerup', stop)
  line.addEventListener('pointercancel', stop)
}
</script>

<template>
  <div
    role="separator"
    aria-orientation="vertical"
    aria-label="Resize the two sides"
    :aria-valuenow="Math.round(at)"
    title="Drag to resize · double-click for two equal sides"
    tabindex="0"
    class="group/line absolute inset-y-0 z-30 flex w-[9px] -translate-x-1/2 cursor-col-resize touch-none justify-center outline-none select-none"
    :style="{ left: `${at}%` }"
    @pointerdown.prevent="start"
    @dblclick="at = 50"
    @keydown.left.prevent="at = keepBoth(at - 2)"
    @keydown.right.prevent="at = keepBoth(at + 2)"
  >
    <span
      class="w-px bg-border transition-[width,background-color] group-hover/line:w-[3px] group-hover/line:bg-foreground/30 group-focus-visible/line:w-[3px] group-focus-visible/line:bg-foreground/30"
    />
  </div>
</template>
