<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import PageBox from './PageBox.vue'
import PairTab from './PairTab.vue'
import PaneResizer from './PaneResizer.vue'
import RepoName from './RepoName.vue'
import ReviewTab from './ReviewTab.vue'
import { usePane } from './pane'
import { rowsOf, type TabsEmits, type TabsProps } from './tabItems'
import { useTabInView } from './useTabInView'

/** The tabs on the side, in one column with the files of the tab on screen. */
const { repo, back, fixed, open, pair, current } = defineProps<TabsProps>()
const emit = defineEmits<TabsEmits>()

const pane = usePane()
const host = useTemplateRef<HTMLElement>('host')
onMounted(() => (pane.host.value = host.value))
onBeforeUnmount(() => (pane.host.value = null))

// Past this many the open reviews scroll, so the files keep their room.
const ROWS = 6
const rows = computed(() => rowsOf(open, pair))
const crowded = computed(() => rows.value.length > ROWS)
useTabInView(useTemplateRef<HTMLElement>('row'), () => [current, open.length])
</script>

<template>
  <header
    v-show="!pane.hidden.value"
    class="ps-bar relative z-1 flex shrink-0 flex-col gap-3 bg-toolbar px-3 pb-2"
    :style="{ width: `${pane.width.value}px` }"
  >
    <PaneResizer :pane="pane" />
    <!-- The button that hides the column stands before the name. It belongs to the shell, so it stays when the column goes. -->
    <div class="-mb-2.5 flex h-[52px] shrink-0 items-center gap-2 pl-[38px]">
      <RepoName :repo="repo" :back="back" class="flex-1" @back="emit('back')" />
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
        <template v-for="tab in rows" :key="'on' in tab ? 'pair' : tab.key">
          <PairTab
            v-if="'on' in tab"
            side
            :pair="tab"
            :current="current"
            @pick="emit('pick', $event)"
            @close="emit('close', $event)"
            @grab="(event, half) => emit('grab', event, half)"
            @swap="emit('swap')"
            @apart="emit('apart')"
          />
          <ReviewTab
            v-else
            side
            :tab="tab"
            :on="tab.key === current"
            :splits="splits"
            :away="pane.hidden.value || dragging"
            @pick="emit('pick', tab)"
            @close="emit('close', tab)"
            @grab="emit('grab', $event, tab)"
            @split="emit('split', tab, $event)"
          />
        </template>
      </div>
    </nav>
    <div ref="host" class="flex min-h-0 flex-1 flex-col pt-1" />
    <!-- The files scroll up to this line, from one edge of the column to the other, so the last one never looks cut off. -->
    <div class="-mx-3 -mt-3 flex shrink-0 flex-wrap items-center gap-0.5 border-t border-(--tab-line) px-2.5 pt-2">
      <slot name="tools" />
    </div>
  </header>
</template>
