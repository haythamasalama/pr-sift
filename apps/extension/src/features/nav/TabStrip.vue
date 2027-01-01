<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import PageBox from './PageBox.vue'
import PairTab from './PairTab.vue'
import RepoName from './RepoName.vue'
import ReviewTab from './ReviewTab.vue'
import { rowsOf, type TabsEmits, type TabsProps } from './tabItems'
import { useTabInView } from './useTabInView'

const { repo, back, fixed, open, pair, current, narrow } = defineProps<TabsProps & { narrow: boolean }>()
const emit = defineEmits<TabsEmits>()

// The row of tabs scrolls once they no longer fit. Before that nothing cuts the curves of the chosen one.
const rows = computed(() => rowsOf(open, pair))
const row = useTemplateRef<HTMLElement>('row')
const { width } = useElementSize(row)
const crowded = shallowRef(false)
async function measure() {
  await nextTick()
  if (row.value) crowded.value = row.value.scrollWidth > row.value.clientWidth + 1
}
onMounted(measure)
watch([width, () => open.map((tab) => tab.number + tab.title).join(), () => current, () => pair], measure)
useTabInView(row, () => [current, open.length, crowded.value])
</script>

<template>
  <header class="ps-bar ps-bar-top relative flex h-[46px] shrink-0 items-end bg-toolbar pr-2.5 pl-3 sm:pl-4">
    <RepoName
      :repo="repo"
      :back="back"
      :short="narrow"
      class="h-[46px] max-w-64 shrink-0 pt-0.5"
      :class="narrow ? 'mr-3' : 'mr-5'"
      @back="emit('back')"
    />
    <nav class="flex min-w-0 flex-1 items-end" aria-label="PR Sift">
      <PageBox
        :tabs="fixed"
        :current="current"
        :bare="narrow"
        class="mr-0 mb-[5px]"
        @pick="emit('pick', $event)"
        @near="emit('near', $event)"
      />
      <div
        ref="row"
        class="flex min-w-0 flex-1 items-end gap-0.5 px-2.5 [&::-webkit-scrollbar]:hidden"
        :class="crowded ? 'overflow-x-auto overflow-y-hidden' : ''"
      >
        <template v-for="tab in rows" :key="'on' in tab ? 'pair' : tab.key">
          <PairTab
            v-if="'on' in tab"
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
            :tab="tab"
            :on="tab.key === current"
            :splits="splits"
            :away="dragging"
            @pick="emit('pick', tab)"
            @close="emit('close', tab)"
            @grab="emit('grab', $event, tab)"
            @split="emit('split', tab, $event)"
          />
        </template>
      </div>
    </nav>
    <div class="flex h-[46px] shrink-0 items-center gap-0.5 pt-0.5"><slot name="tools" /></div>
  </header>
</template>
