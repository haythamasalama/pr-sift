<script setup lang="ts">
import { nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import PageBox from './PageBox.vue'
import RepoName from './RepoName.vue'
import ReviewTab from './ReviewTab.vue'
import type { TabsEmits, TabsProps } from './tabItems'
import { useSlide } from './useSlide'
import { useTabInView } from './useTabInView'

const { repo, fixed, open, current, narrow } = defineProps<TabsProps & { narrow: boolean }>()
const emit = defineEmits<TabsEmits>()

useSlide(useTemplateRef<HTMLElement>('bar'), () => current)

// The row of tabs scrolls once they no longer fit. Before that nothing cuts the curves of the chosen one.
const row = useTemplateRef<HTMLElement>('row')
const { width } = useElementSize(row)
const crowded = shallowRef(false)
async function measure() {
  await nextTick()
  if (row.value) crowded.value = row.value.scrollWidth > row.value.clientWidth + 1
}
onMounted(measure)
watch([width, () => open.map((tab) => tab.number + tab.title).join(), () => current], measure)
useTabInView(row, () => [current, open.length, crowded.value])
</script>

<template>
  <header ref="bar" class="ps-bar ps-bar-top relative flex h-[46px] shrink-0 items-end bg-toolbar pr-2.5 pl-3 sm:pl-4">
    <RepoName :repo="repo" :short="narrow" class="h-[46px] max-w-64 shrink-0 pt-0.5" :class="narrow ? 'mr-3' : 'mr-5'" />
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
        <ReviewTab
          v-for="tab in open"
          :key="tab.key"
          :tab="tab"
          :on="tab.key === current"
          @pick="emit('pick', tab)"
          @close="emit('close', tab)"
        />
      </div>
    </nav>
    <div class="flex h-[46px] shrink-0 items-center gap-0.5 pt-0.5"><slot name="tools" /></div>
  </header>
</template>
