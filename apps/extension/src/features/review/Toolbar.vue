<script setup lang="ts">
import { NotepadText, PanelLeft } from '@lucide/vue'
import CountBadge from '@/components/CountBadge.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import ProgressRing from './ProgressRing.vue'

defineProps<{
  title: string
  number: number
  done: number
  total: number
  /** Viewed and total files of the whole pull request, shown in the tooltip when filters narrow the count. */
  overall?: { done: number; total: number }
  noteCount: number
  compact: boolean
  loading?: boolean
  /** Nothing loaded, so there is no progress to show. */
  failed?: boolean
  /** Another review beside this one is in use. */
  quiet?: boolean
}>()

const emit = defineEmits<{ openNotes: []; toggleSidebar: [] }>()
</script>

<template>
  <!-- The header follows its own width, not the window's: zoom or a bigger default font in Chrome must not push
       Approve and Merge under the title while there is room beside it. -->
  <div class="@container border-b">
    <header
      class="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-2 pt-1 pr-[calc(0.75rem+var(--shell-end,0px))] pl-[calc(0.75rem+var(--shell-start,0px))] @min-[480px]:gap-x-3 @min-[640px]:flex-nowrap"
    >
      <slot name="lead" />
      <Button
        v-if="compact"
        variant="ghost"
        size="icon"
        class="order-1 size-[30px] shrink-0 text-muted-foreground @min-[640px]:order-none"
        aria-label="Toggle sidebar"
        title="Files and filters"
        @click="emit('toggleSidebar')"
      >
        <PanelLeft />
      </Button>
      <div class="order-1 min-w-0 flex-1 @min-[640px]:order-none">
        <div v-if="loading" class="flex h-[22px] items-center"><Skeleton class="h-3 w-[min(30rem,60vw)]" /></div>
        <h2
          v-else
          class="truncate text-[15px] leading-[22px] font-medium"
          :class="quiet ? 'text-muted-foreground' : ''"
          :title="`${title} #${number}`.trim()"
        >
          {{ title }} <span class="font-normal text-muted-foreground" :class="title ? 'ml-1' : ''">#{{ number }}</span>
        </h2>
      </div>
      <div class="order-2 basis-full @min-[640px]:hidden" />

      <div class="order-3 flex shrink-0 empty:hidden @min-[640px]:order-none"><slot name="notice" /></div>

      <Skeleton v-if="loading" class="order-3 h-4 w-11 @min-[640px]:order-none" />
      <div
        v-else-if="!failed"
        class="order-3 flex shrink-0 items-center gap-2 px-1.5 text-[13px] tabular-nums @min-[640px]:order-none"
        :title="`${done} of ${total} files viewed · ${total - done} left${overall && overall.total !== total ? ` · ${overall.done} of ${overall.total} in the whole pull request` : ''}`"
      >
        <ProgressRing :done="done" :total="total" />
        <span class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CountBadge :count="`${done}/${total}`" />
          <span class="hidden @min-[820px]:inline">viewed</span>
        </span>
      </div>

      <div class="order-3 flex-1 @min-[640px]:hidden" />

      <div class="order-3 flex shrink-0 items-center gap-2 @min-[640px]:order-none">
        <div class="flex shrink-0 items-center gap-2 empty:hidden"><slot name="actions" /></div>

        <Button
          variant="ghost"
          size="icon"
          class="relative shrink-0 text-muted-foreground"
          title="Your private notes"
          :aria-label="noteCount ? `Notes, ${noteCount} open` : 'Notes'"
          @click="emit('openNotes')"
        >
          <NotepadText />
          <Badge
            v-if="noteCount"
            class="pointer-events-none absolute top-px right-0 h-[15px] min-w-[15px] px-1 text-[10px] font-bold ring-2 ring-background"
            >{{ noteCount }}</Badge
          >
        </Button>
        <slot name="end" />
      </div>
    </header>
    <div class="px-3 pb-2 empty:hidden"><slot name="meta" /></div>
  </div>
</template>
