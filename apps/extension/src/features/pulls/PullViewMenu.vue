<script setup lang="ts">
import { SlidersHorizontal } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Toggle } from '@/components/ui/toggle'
import { CHIP } from '@/components/controls'
import DensityToggle from './DensityToggle.vue'
import { TOOL } from './controls'
import type { PullDetail, PullViewStore } from './usePullView'

const { store, ci } = defineProps<{ store: PullViewStore; ci: boolean }>()
const { view, hidden, showsDefault } = store

const DETAILS: { value: PullDetail; label: string }[] = [
  { value: 'labels', label: 'Labels' },
  { value: 'author', label: 'Author' },
  { value: 'branch', label: 'Branch' },
  { value: 'time', label: 'Last update' },
  { value: 'size', label: 'Lines changed' },
  { value: 'comments', label: 'Comments' },
  { value: 'checks', label: 'CI checks' },
  { value: 'review', label: 'Review' },
]
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button size="xs" variant="ghost" :class="TOOL"
        ><SlidersHorizontal /> View<span v-if="hidden" class="text-muted-foreground">· {{ hidden }} hidden</span></Button
      >
    </PopoverTrigger>
    <PopoverContent align="end" class="w-72 gap-2.5 p-3">
      <div class="flex h-6 items-center justify-between">
        <span class="text-xs font-medium text-muted-foreground">Show on each row</span>
        <Button v-if="!showsDefault" variant="ghost" size="xs" @click="store.resetShown">Reset</Button>
      </div>
      <div role="group" aria-label="Show on each row" class="flex flex-wrap gap-1.5">
        <Toggle
          v-for="d in DETAILS.filter((detail) => ci || detail.value !== 'checks')"
          :key="d.value"
          size="sm"
          :class="[CHIP, 'min-w-0 data-[state=off]:text-muted-foreground data-[state=on]:bg-secondary']"
          :model-value="view.shown[d.value]"
          @update:model-value="(on) => store.show(d.value, on)"
          >{{ d.label }}</Toggle
        >
      </div>
      <div class="flex items-center justify-between pt-1">
        <span class="text-xs font-medium text-muted-foreground">Row height</span>
        <DensityToggle :model-value="view.density" @update:model-value="store.setDensity" />
      </div>
    </PopoverContent>
  </Popover>
</template>
