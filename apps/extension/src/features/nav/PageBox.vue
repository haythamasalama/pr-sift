<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
import CountBadge from '../../components/CountBadge.vue'
import { plainClick } from './clicks'
import type { FixedTab } from './tabItems'

/** Code and Pull requests, which are always there: a thin box around them sets them apart from the open reviews. */
const {
  tabs,
  current,
  side = false,
  bare = false,
} = defineProps<{
  tabs: FixedTab[]
  current: string
  side?: boolean
  /** No room for the names. */
  bare?: boolean
}>()
const emit = defineEmits<{ pick: [tab: FixedTab]; near: [tab: FixedTab] }>()
</script>

<template>
  <!-- On the side the box is as wide as what it holds, and measures the column to know when the icons no longer fit. -->
  <div class="shrink-0" :class="side ? '@container' : ''">
    <div class="flex w-fit max-w-full gap-0.5 rounded-(--tab-radius) bg-(--box-ground) p-[3px] inset-ring inset-ring-(--box)">
      <a
        v-for="tab in tabs"
        :key="tab.key"
        :href="tab.href"
        :title="tab.title ?? (bare ? tab.label : undefined)"
        :aria-label="bare ? tab.label : undefined"
        :aria-current="tab.key === current ? 'page' : undefined"
        class="relative flex h-7 min-w-0 items-center rounded-lg text-(length:--tab-text) font-medium text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
        :class="[
          tab.key === current ? '' : 'hover:bg-accent',
          side ? 'gap-2 px-2.5 @max-[250px]:px-2' : 'gap-[9px] px-3',
          tab.key === 'code' ? 'shrink-0' : '',
        ]"
        @click="plainClick($event, () => emit('pick', tab))"
        @pointerenter="emit('near', tab)"
      >
        <span v-if="tab.key === current" class="ps-slab" aria-hidden="true" />
        <component
          :is="tab.icon"
          class="relative size-4 shrink-0"
          :class="[tab.key === current ? '' : 'text-muted-foreground', side ? '@max-[250px]:hidden' : '']"
        />
        <span v-if="!bare" class="relative truncate">{{ tab.label }}</span>
        <CountBadge v-if="tab.count !== undefined" :count="tab.count" :on="tab.key === current" />
        <Skeleton v-else-if="tab.counting" class="relative h-[18px] w-5 shrink-0 rounded-full bg-(--count)" />
      </a>
    </div>
  </div>
</template>
