<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import PageBox from './PageBox.vue'
import PaneResizer from './PaneResizer.vue'
import RepoName from './RepoName.vue'
import ReviewTab from './ReviewTab.vue'
import { usePane } from './pane'
import type { TabsEmits, TabsProps } from './tabItems'
import { useSlide } from './useSlide'
import { useTabInView } from './useTabInView'

/** The tabs on the side, in one column with the files of the tab on screen. */
const { repo, fixed, open, current } = defineProps<TabsProps>()
const emit = defineEmits<TabsEmits>()

const pane = usePane()
const host = useTemplateRef<HTMLElement>('host')
onMounted(() => (pane.host.value = host.value))
onBeforeUnmount(() => (pane.host.value = null))

useSlide(useTemplateRef<HTMLElement>('bar'), () => current)

// Past this many the open reviews scroll, so the files keep their room.
const ROWS = 6
const crowded = computed(() => open.length > ROWS)
useTabInView(useTemplateRef<HTMLElement>('row'), () => [current, open.length])
</script>

<template>
  <header
    v-show="!pane.hidden.value"
    ref="bar"
    class="ps-bar relative z-1 flex shrink-0 flex-col gap-3 bg-toolbar px-3 pb-2"
    :style="{ width: `${pane.width.value}px` }"
  >
    <PaneResizer :pane="pane" />
    <!-- The button that hides the column stands before the name. It belongs to the shell, so it stays when the column goes. -->
    <div class="-mb-2.5 flex h-[52px] shrink-0 items-center gap-2 pl-[38px]">
      <RepoName :repo="repo" class="flex-1" />
      <slot name="close" />
    </div>
    <nav class="flex shrink-0 flex-col" aria-label="PR Sift">
      <PageBox :tabs="fixed" :current="current" side @pick="emit('pick', $event)" @near="emit('near', $event)" />
      <div
        v-if="open.length"
        ref="row"
        class="-mr-[13px] flex flex-col gap-0.5 pt-3 pb-2.5 [&::-webkit-scrollbar]:hidden"
        :class="crowded ? 'max-h-64 overflow-x-hidden overflow-y-auto' : '-mb-2.5'"
      >
        <ReviewTab
          v-for="tab in open"
          :key="tab.key"
          side
          :tab="tab"
          :on="tab.key === current"
          :away="pane.hidden.value"
          @pick="emit('pick', tab)"
          @close="emit('close', tab)"
        />
      </div>
    </nav>
    <div ref="host" class="flex min-h-0 flex-1 flex-col pt-1" />
    <div class="-ml-0.5 flex shrink-0 flex-wrap items-center gap-0.5"><slot name="tools" /></div>
  </header>
</template>
