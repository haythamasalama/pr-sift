<script setup lang="ts">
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
  <div class="flex shrink-0 gap-0.5 rounded-(--tab-radius) p-[3px] ring-1 ring-foreground/13 ring-inset" :class="side ? '' : 'h-[34px]'">
    <a
      v-for="(tab, i) in tabs"
      :key="tab.key"
      :href="tab.href"
      :title="bare ? tab.label : undefined"
      :aria-label="bare ? tab.label : undefined"
      :aria-current="tab.key === current ? 'page' : undefined"
      class="relative flex h-7 min-w-0 items-center gap-[9px] rounded-lg px-3 text-[13px] font-medium no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      :class="[
        tab.key === current ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
        side && i === tabs.length - 1 ? 'flex-1' : 'shrink-0',
      ]"
      @click="plainClick($event, () => emit('pick', tab))"
      @pointerenter="emit('near', tab)"
    >
      <span v-if="tab.key === current" class="ps-slab" aria-hidden="true" />
      <component :is="tab.icon" class="relative size-4 shrink-0" />
      <span v-if="!bare" class="relative truncate">{{ tab.label }}</span>
      <span
        v-if="tab.count !== undefined"
        class="relative ml-auto flex h-[18px] min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums"
        :class="tab.key === current ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'"
        >{{ tab.count }}</span
      >
    </a>
  </div>
</template>
