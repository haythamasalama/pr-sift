<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { columns, keepBoth } from './halves'

/** The line between two halves, which share the element it stands in. The number changes once it is let go. */
const at = defineModel<number>({ required: true })

const el = useTemplateRef<HTMLElement>('line')
let page: HTMLElement | null = null
const draw = (share: number) => page?.style.setProperty('grid-template-columns', columns(share))
onMounted(() => {
  page = el.value!.parentElement
  draw(at.value)
})
watch(at, draw)
onBeforeUnmount(() => page?.style.removeProperty('grid-template-columns'))

function start(event: PointerEvent) {
  const line = event.currentTarget as HTMLElement
  const box = line.parentElement!.getBoundingClientRect()
  let share = at.value
  line.setPointerCapture(event.pointerId)
  // The browser sends one move a frame at most.
  const move = (e: PointerEvent) => {
    if (!box.width) return
    share = keepBoth(((e.clientX - box.left) / box.width) * 100)
    draw(share)
  }
  const stop = () => {
    at.value = share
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
    ref="line"
    role="separator"
    aria-orientation="vertical"
    aria-label="Resize the two sides"
    :aria-valuenow="Math.round(at)"
    title="Drag to resize · double-click for two equal sides"
    tabindex="0"
    class="group/line absolute inset-y-0 left-0 z-30 col-[2/3] flex w-[9px] -translate-x-1/2 cursor-col-resize touch-none justify-center outline-none select-none"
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
