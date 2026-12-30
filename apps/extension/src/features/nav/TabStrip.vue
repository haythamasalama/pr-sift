<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import ProgressRing from '../review/ProgressRing.vue'
import RepoName from './RepoName.vue'
import { plainClick } from './clicks'
import type { TabsEmits, TabsProps } from './tabItems'
import { useTabInView } from './useTabInView'

const { repo, fixed, open, current, narrow } = defineProps<TabsProps & { narrow: boolean }>()
const emit = defineEmits<TabsEmits>()

// Past this many the titles would be a few letters each, so the numbers stand alone.
const NAMED = 5
const numbersOnly = computed(() => narrow || open.length > NAMED)
useTabInView(useTemplateRef<HTMLElement>('row'), () => [current, open.length, numbersOnly.value])
</script>

<template>
  <header class="flex h-[46px] shrink-0 items-end gap-0 pr-2.5 pl-3.5">
    <RepoName :repo="repo" :short="narrow" class="h-9 max-w-64 shrink-0" :class="narrow ? 'mr-2' : 'mr-5'" />
    <nav class="flex min-w-0 flex-1 items-end pr-4" aria-label="PR Sift">
      <a
        v-for="tab in fixed"
        :key="tab.key"
        :href="tab.href"
        :title="narrow ? tab.label : undefined"
        :aria-label="narrow ? tab.label : undefined"
        :aria-current="tab.key === current ? 'page' : undefined"
        :data-on="tab.key === current || undefined"
        class="ps-tab ps-tab-top relative flex h-9 shrink-0 items-center gap-2 rounded-t-(--tab-radius) px-3.5 text-[13px] no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset [&>svg]:size-[15px]"
        :class="tab.key === current ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'"
        @click="plainClick($event, () => emit('pick', tab))"
        @pointerenter="emit('near', tab)"
      >
        <component :is="tab.icon" />
        <span v-if="!narrow">{{ tab.label }}</span>
        <span v-if="tab.count !== undefined" class="rounded-full bg-well px-1.5 text-[11px] leading-4 text-foreground tabular-nums">{{
          tab.count
        }}</span>
      </a>
      <span v-if="open.length" aria-hidden="true" class="mx-2.5 mb-2.5 h-4 w-px shrink-0 bg-foreground/15" />
      <div
        ref="row"
        class="flex min-w-0 flex-1 gap-0.5 [&::-webkit-scrollbar]:hidden"
        :class="numbersOnly ? 'overflow-x-auto overflow-y-hidden px-3 -mx-3' : ''"
      >
        <div
          v-for="tab in open"
          :key="tab.key"
          :data-on="tab.key === current || undefined"
          class="ps-tab ps-tab-top group/tab relative flex h-9 items-center rounded-t-(--tab-radius)"
          :class="[
            tab.key === current ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            numbersOnly ? 'shrink-0' : 'max-w-[268px] min-w-[92px] flex-[0_1_268px]',
          ]"
        >
          <a
            :href="tab.href"
            :title="`${tab.number} ${tab.title}`"
            :aria-label="`${tab.number} ${tab.title}`"
            :aria-current="tab.key === current ? 'page' : undefined"
            class="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-t-(--tab-radius) pl-3 text-[13px] text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            :class="tab.key === current ? 'font-medium' : ''"
            @click="plainClick($event, () => emit('pick', tab))"
            @auxclick.middle.prevent="emit('close', tab)"
          >
            <ProgressRing small :done="tab.done" :total="tab.total" />
            <span class="shrink-0 tabular-nums">{{ tab.number }}</span>
            <span v-if="!numbersOnly" class="truncate">{{ tab.title }}</span>
          </a>
          <Button
            variant="ghost"
            size="icon-xs"
            class="mr-1.5 ml-1 size-[22px] shrink-0 text-muted-foreground group-focus-within/tab:opacity-100 group-hover/tab:opacity-100"
            :class="tab.key === current ? '' : 'opacity-0'"
            :aria-label="`Close ${tab.number}`"
            title="Close tab"
            @click="emit('close', tab)"
            ><X class="size-[13px]"
          /></Button>
        </div>
      </div>
    </nav>
    <div class="flex h-9 shrink-0 items-center gap-0.5 pb-0.5"><slot name="tools" /></div>
  </header>
</template>
