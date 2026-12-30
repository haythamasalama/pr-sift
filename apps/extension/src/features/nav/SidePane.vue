<script setup lang="ts">
import { useTemplateRef } from 'vue'
import PaneResizer from './PaneResizer.vue'
import PaneToggle from './PaneToggle.vue'
import type { Pane } from './pane'

/**
 * The files beside a page. With the tabs on top it is a column of its own, and with the tabs on the side it goes into
 * theirs. The button that hides it stands at the same point either way.
 */
const {
  pane,
  active = true,
  toggle = true,
} = defineProps<{
  pane: Pane
  /** False while another tab is on screen. */
  active?: boolean
  /** False where the page has its own button for the files. */
  toggle?: boolean
}>()

const el = useTemplateRef<HTMLElement>('el')
defineExpose({ el })
</script>

<template>
  <div v-if="pane.compact.value && pane.drawer.value" class="absolute inset-0 z-20 bg-black/40" @click="pane.done()" />
  <!-- One element that moves, not two: the open folders and the scroll stay when the tabs change places. -->
  <Teleport :to="pane.host.value" :disabled="!pane.host.value">
    <aside
      v-show="active && (pane.host.value || pane.shown.value)"
      ref="el"
      class="flex min-h-0 flex-col gap-1"
      :class="
        pane.host.value
          ? 'flex-1'
          : [
              'shrink-0 border-r bg-sidebar px-3 pt-2',
              pane.compact.value ? 'absolute inset-y-0 left-0 z-30 w-[min(22rem,88vw)] shadow-overlay' : 'relative',
            ]
      "
      :style="pane.host.value || pane.compact.value ? undefined : { width: `${pane.width.value}px` }"
    >
      <PaneResizer v-if="!pane.host.value && !pane.compact.value" :pane="pane" />
      <div class="shrink-0" :class="pane.host.value || !toggle ? '' : 'pl-[38px]'"><slot name="search" /></div>
      <slot />
    </aside>
  </Teleport>
  <PaneToggle
    v-if="toggle && !pane.host.value"
    v-show="active"
    :shown="pane.shown.value"
    what="files"
    class="absolute top-[11px] left-3 z-40"
    @click="pane.toggle()"
  />
</template>
