<script setup lang="ts">
import ProgressRing from '../review/ProgressRing.vue'
import TabMenu from './TabMenu.vue'
import { plainClick } from './clicks'
import { shortTitle, type OpenTab, type PairOfTabs } from './tabItems'

/** The two reviews that share the page, as one tab. */
const { pair, current, side = false } = defineProps<{ pair: PairOfTabs; current: string; side?: boolean }>()
const emit = defineEmits<{ pick: [tab: OpenTab]; close: [tab: OpenTab]; grab: [event: PointerEvent, tab: OpenTab]; swap: []; apart: [] }>()
</script>

<template>
  <TabMenu paired @swap="emit('swap')" @apart="emit('apart')">
    <div
      role="group"
      aria-label="Side by side"
      data-pair
      class="ps-tab relative flex min-w-0 items-center text-foreground"
      :class="[
        side ? 'h-9 shrink-0' : pair.on ? 'h-10 max-w-[620px] min-w-64 flex-1 pb-1' : 'h-10 shrink-0 pb-1',
        side ? (pair.on ? 'pr-[13px]' : 'mr-[13px]') : '',
      ]"
      :data-on="pair.on || undefined"
    >
      <span v-if="pair.on" class="ps-slab" :class="side ? 'ps-slab-side' : 'ps-slab-top'" aria-hidden="true" />
      <template v-for="(tab, i) in [pair.left, pair.right]" :key="tab?.key ?? 'empty'">
        <span v-if="i" class="relative h-5 w-px shrink-0 bg-border" aria-hidden="true" />
        <a
          v-if="tab"
          :href="tab.href"
          :title="`${tab.number} ${tab.title}`"
          :aria-label="`${tab.number} ${tab.title}`"
          :aria-current="tab.key === current ? 'page' : undefined"
          draggable="false"
          class="relative flex h-full min-w-0 items-center gap-2 rounded-lg px-3 text-(length:--tab-text) font-medium no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
          :class="[pair.on || side ? 'flex-1' : '', pair.on && tab.key !== current ? 'text-muted-foreground' : 'text-inherit']"
          @click="plainClick($event, () => emit('pick', tab))"
          @auxclick.middle.prevent="emit('close', tab)"
          @pointerdown="emit('grab', $event, tab)"
        >
          <ProgressRing small :done="tab.done" :total="tab.total" />
          <span class="shrink-0 tabular-nums">{{ tab.number }}</span>
          <span v-if="pair.on || side" class="truncate">{{ shortTitle(tab.title) }}</span>
        </a>
        <span
          v-else
          class="relative min-w-0 truncate px-3 text-(length:--tab-text) text-muted-foreground"
          :class="pair.on || side ? 'flex-1' : ''"
          >Choose a tab</span
        >
      </template>
    </div>
  </TabMenu>
</template>
