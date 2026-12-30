<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { X } from '@lucide/vue'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import ProgressRing from '../review/ProgressRing.vue'
import RepoIcon from './RepoIcon.vue'
import { plainClick } from './clicks'
import type { TabsEmits, TabsProps } from './tabItems'
import { useTabInView } from './useTabInView'

// Narrow on purpose: the browser may have a sidebar of its own, and the file tree is one more.
const { repo, open, current } = defineProps<TabsProps>()
const emit = defineEmits<TabsEmits>()
useTabInView(useTemplateRef<HTMLElement>('row'), () => [current, open.length])

const ITEM =
  'flex w-14 flex-col items-center gap-1 rounded-lg pt-2 pb-1.5 text-[11px] leading-[14px] text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset'
const tone = (key: string) =>
  key === current ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
</script>

<template>
  <header class="flex w-[68px] shrink-0 flex-col items-center border-r pt-2.5 pb-2">
    <TooltipProvider :delay-duration="200">
      <Tooltip>
        <TooltipTrigger as-child>
          <h1 class="mb-3 shrink-0">
            <RepoIcon :owner="repo?.owner" class="size-7 rounded-lg" />
            <span class="sr-only">{{ repo ? `${repo.owner}/${repo.repo}` : 'All repositories' }}</span>
          </h1>
        </TooltipTrigger>
        <TooltipContent side="right" :side-offset="4">{{ repo ? `${repo.owner}/${repo.repo}` : 'All repositories' }}</TooltipContent>
      </Tooltip>
      <nav class="flex min-h-0 w-full flex-1 flex-col items-center" aria-label="PR Sift">
        <div class="flex shrink-0 flex-col gap-1">
          <a
            v-for="tab in fixed"
            :key="tab.key"
            :href="tab.href"
            :title="tab.label"
            :aria-label="tab.count === undefined ? tab.label : `${tab.label}, ${tab.count}`"
            :aria-current="tab.key === current ? 'page' : undefined"
            :data-on="tab.key === current || undefined"
            class="ps-tab ps-tab-side relative [&>svg]:size-[18px]"
            :class="[ITEM, tone(tab.key)]"
            @click="plainClick($event, () => emit('pick', tab))"
            @pointerenter="emit('near', tab)"
          >
            <component :is="tab.icon" />
            <span>{{ tab.short }}</span>
            <span
              v-if="tab.count !== undefined"
              class="absolute top-1 left-[calc(50%+5px)] min-w-4 rounded-full bg-well px-1 text-center text-[10px] leading-4 font-medium text-foreground tabular-nums ring-2 ring-toolbar"
              >{{ tab.count }}</span
            >
          </a>
        </div>
        <span v-if="open.length" aria-hidden="true" class="my-2.5 h-px w-7 shrink-0 bg-border" />
        <div
          ref="row"
          class="flex min-h-0 w-full flex-1 flex-col items-center gap-1 overflow-x-hidden overflow-y-auto [&::-webkit-scrollbar]:hidden"
        >
          <Tooltip v-for="tab in open" :key="tab.key">
            <div
              :data-on="tab.key === current || undefined"
              class="ps-tab ps-tab-side group/tab relative shrink-0 rounded-lg"
              :class="tone(tab.key)"
            >
              <TooltipTrigger as-child>
                <a
                  :href="tab.href"
                  :aria-label="`${tab.number} ${tab.title}`"
                  :aria-current="tab.key === current ? 'page' : undefined"
                  :class="ITEM"
                  @click="plainClick($event, () => emit('pick', tab))"
                  @auxclick.middle.prevent="emit('close', tab)"
                >
                  <ProgressRing small :done="tab.done" :total="tab.total" />
                  <span class="max-w-full truncate px-1 tabular-nums">#{{ tab.pr.number }}</span>
                </a>
              </TooltipTrigger>
              <button
                type="button"
                class="absolute top-0.5 right-0.5 flex size-[18px] items-center justify-center rounded-full bg-popover text-muted-foreground opacity-0 shadow-overlay outline-none group-hover/tab:opacity-100 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/50"
                :aria-label="`Close ${tab.number}`"
                title="Close tab"
                @click="emit('close', tab)"
              >
                <X class="size-3" />
              </button>
            </div>
            <TooltipContent side="right" :side-offset="4" class="flex-col items-start gap-0">
              <span class="font-medium">{{ tab.title || tab.number }}</span>
              <span class="tabular-nums opacity-70"
                >{{ tab.number }}<template v-if="tab.total"> · {{ tab.done }}/{{ tab.total }} viewed</template></span
              >
            </TooltipContent>
          </Tooltip>
        </div>
      </nav>
    </TooltipProvider>
    <div class="shrink-0 pt-2"><slot name="tools" /></div>
  </header>
</template>
