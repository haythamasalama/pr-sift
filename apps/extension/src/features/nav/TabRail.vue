<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import ProgressRing from '../review/ProgressRing.vue'
import RepoName from './RepoName.vue'
import { plainClick } from './clicks'
import type { TabsEmits, TabsProps } from './tabItems'
import { useTabInView } from './useTabInView'

const { open, current } = defineProps<TabsProps>()
const emit = defineEmits<TabsEmits>()
useTabInView(useTemplateRef<HTMLElement>('row'), () => [current, open.length])
</script>

<template>
  <header class="flex w-[236px] shrink-0 flex-col pt-3.5 pb-2.5 pl-2.5">
    <RepoName :repo="repo" class="mb-4 h-7 shrink-0 pr-2.5 pl-1.5" />
    <nav class="flex min-h-0 flex-1 flex-col" aria-label="PR Sift">
      <div class="flex flex-col gap-0.5">
        <a
          v-for="tab in fixed"
          :key="tab.key"
          :href="tab.href"
          :aria-current="tab.key === current ? 'page' : undefined"
          :data-on="tab.key === current || undefined"
          class="ps-tab ps-tab-side relative flex h-9 items-center gap-2.5 rounded-l-(--tab-radius) pr-3.5 pl-[11px] text-[13px] no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset [&>svg]:size-[15px]"
          :class="tab.key === current ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'"
          @click="plainClick($event, () => emit('pick', tab))"
          @pointerenter="emit('near', tab)"
        >
          <component :is="tab.icon" />
          <span class="flex-1">{{ tab.label }}</span>
          <span v-if="tab.count !== undefined" class="rounded-full bg-well px-1.5 text-[11px] leading-4 text-foreground tabular-nums">{{
            tab.count
          }}</span>
        </a>
      </div>
      <h2 v-if="open.length" class="mt-[22px] mb-1.5 shrink-0 pl-[11px] text-xs leading-[18px] font-medium text-muted-foreground">
        Open reviews
      </h2>
      <div
        ref="row"
        class="-my-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-x-hidden overflow-y-auto py-3 [&::-webkit-scrollbar]:hidden"
      >
        <div
          v-for="tab in open"
          :key="tab.key"
          :data-on="tab.key === current || undefined"
          class="ps-tab ps-tab-side group/tab relative flex shrink-0 items-center rounded-l-(--tab-radius)"
          :class="tab.key === current ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'"
        >
          <a
            :href="tab.href"
            :title="`${tab.number} ${tab.title}`"
            :aria-label="`${tab.number} ${tab.title}`"
            :aria-current="tab.key === current ? 'page' : undefined"
            class="flex h-[52px] min-w-0 flex-1 items-center gap-2.5 rounded-l-(--tab-radius) pl-[11px] text-[13px] text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            @click="plainClick($event, () => emit('pick', tab))"
            @auxclick.middle.prevent="emit('close', tab)"
          >
            <ProgressRing small :done="tab.done" :total="tab.total" />
            <span class="flex min-w-0 flex-1 flex-col leading-[18px]">
              <span class="truncate" :class="tab.key === current ? 'font-medium' : ''">{{ tab.title || tab.number }}</span>
              <span class="truncate text-xs text-muted-foreground tabular-nums"
                >{{ tab.number }}<template v-if="tab.total"> · {{ tab.done }}/{{ tab.total }} viewed</template></span
              >
            </span>
          </a>
          <Button
            variant="ghost"
            size="icon-xs"
            class="mr-2 ml-1 size-[22px] shrink-0 text-muted-foreground group-focus-within/tab:opacity-100 group-hover/tab:opacity-100"
            :class="tab.key === current ? '' : 'opacity-0'"
            :aria-label="`Close ${tab.number}`"
            title="Close tab"
            @click="emit('close', tab)"
            ><X class="size-[13px]"
          /></Button>
        </div>
      </div>
    </nav>
    <div class="flex shrink-0 items-center pr-2 pt-2"><slot name="tools" /></div>
  </header>
</template>
