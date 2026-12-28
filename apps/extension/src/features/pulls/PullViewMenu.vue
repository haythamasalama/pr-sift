<script setup lang="ts">
import { computed } from 'vue'
import { SlidersHorizontal } from '@lucide/vue'
import type { PullGrouping, PullScope } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import SegmentedTabs from './SegmentedTabs.vue'
import { GROUPINGS, type PullDensity, type PullDetail, type PullViewStore } from './usePullView'

const { scope, store } = defineProps<{ scope: PullScope; store: PullViewStore }>()
const { view, hidden, isDefault } = store

const DETAILS: { title: string; items: { value: PullDetail; label: string; hint: string }[] }[] = [
  { title: 'Beside the title', items: [{ value: 'labels', label: 'Labels', hint: 'refactor, feature' }] },
  {
    title: 'Under the title',
    items: [
      { value: 'author', label: 'Author', hint: 'Photo and name' },
      { value: 'branch', label: 'Branch', hint: 'Off by default' },
      { value: 'time', label: 'Last update', hint: '3 hours ago' },
      { value: 'size', label: 'Lines changed', hint: '+12 −3' },
      { value: 'comments', label: 'Comments', hint: 'When there are any' },
    ],
  },
  {
    title: 'Status',
    items: [
      { value: 'checks', label: 'Checks', hint: 'Green, amber or red dot' },
      { value: 'review', label: 'Review', hint: 'Approved, Needs review…' },
    ],
  },
]
const DENSITIES: { value: PullDensity; label: string }[] = [
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' },
]

const grouping = computed(() => GROUPINGS[scope].find((g) => g.value === view.value.grouping[scope])!)
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button size="sm" variant="outline"
        ><SlidersHorizontal /> View<span v-if="grouping.value !== 'none'" class="text-muted-foreground"
          >· by {{ grouping.label.toLowerCase() }}</span
        ><span v-else-if="hidden" class="text-muted-foreground">· {{ hidden }} hidden</span></Button
      >
    </PopoverTrigger>
    <PopoverContent align="end" class="max-h-[min(var(--reka-popover-content-available-height),640px)] w-[360px] gap-0 overflow-hidden p-0">
      <div class="flex shrink-0 flex-col gap-2 border-b border-border p-3.5">
        <span class="text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">Group by</span>
        <SegmentedTabs
          :model-value="grouping.value"
          :options="GROUPINGS[scope]"
          label="Group by"
          class="w-full [&>*]:flex-1"
          @update:model-value="(v: PullGrouping) => store.groupBy(scope, v)"
        />
        <span class="text-xs text-muted-foreground">{{ grouping.hint }}</span>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto py-1">
        <template v-for="g in DETAILS" :key="g.title">
          <p class="px-3.5 pt-3 pb-1 text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">{{ g.title }}</p>
          <label v-for="o in g.items" :key="o.value" class="flex h-8 cursor-pointer items-center gap-3 px-3.5 text-sm hover:bg-accent">
            <Switch :model-value="view.shown[o.value]" :aria-label="o.label" @update:model-value="(v) => store.show(o.value, !!v)" />
            <span>{{ o.label }}</span>
            <span class="ml-auto text-xs text-muted-foreground">{{ o.hint }}</span>
          </label>
        </template>
        <p class="px-3.5 pt-3 pb-1.5 text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">Density</p>
        <div class="px-3.5 pb-3">
          <SegmentedTabs
            :model-value="view.density"
            :options="DENSITIES"
            label="Density"
            class="w-full [&>*]:flex-1"
            @update:model-value="store.setDensity"
          />
        </div>
      </div>
      <div class="flex shrink-0 items-center justify-between border-t border-border px-3.5 py-2 text-xs text-muted-foreground">
        <span>Applies to every list</span>
        <Button variant="ghost" size="sm" class="h-7 px-2" :disabled="isDefault" @click="store.reset">Reset</Button>
      </div>
    </PopoverContent>
  </Popover>
</template>
