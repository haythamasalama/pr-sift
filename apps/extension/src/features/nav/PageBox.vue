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
  <div
    class="flex shrink-0 gap-0.5 rounded-(--tab-radius) p-[3px] ring-1 ring-foreground/13 ring-inset"
    :class="side ? '@container' : 'h-[34px]'"
  >
    <a
      v-for="(tab, i) in tabs"
      :key="tab.key"
      :href="tab.href"
      :title="bare ? tab.label : undefined"
      :aria-label="bare ? tab.label : undefined"
      :aria-current="tab.key === current ? 'page' : undefined"
      class="relative flex h-7 min-w-0 items-center rounded-lg text-(length:--tab-text) font-medium text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      :class="[
        tab.key === current ? '' : 'hover:bg-accent',
        side ? 'gap-2 px-2.5 @max-[250px]:px-2' : 'gap-[9px] px-3',
        side && i === tabs.length - 1 ? 'flex-1' : 'shrink-0',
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
      <span
        v-if="tab.count !== undefined"
        class="relative ml-auto flex h-[18px] min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums"
        :class="tab.key === current ? 'bg-primary text-primary-foreground' : 'bg-chosen text-foreground'"
        >{{ tab.count }}</span
      >
    </a>
  </div>
</template>
