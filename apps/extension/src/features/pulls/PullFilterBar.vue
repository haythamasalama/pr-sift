<script setup lang="ts">
import { computed } from 'vue'
import { Search, X } from '@lucide/vue'
import type { PullFilters, PullItem } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { filterKinds, toggleFilter } from './filterKinds'

const { pulls, shown } = defineProps<{ pulls: PullItem[]; shown: number }>()
const emit = defineEmits<{ clear: [] }>()
const filters = defineModel<PullFilters>('filters', { required: true })
const text = defineModel<string>('text', { required: true })

const active = computed(() =>
  filterKinds(pulls).flatMap(({ kind, name, choices }) =>
    filters.value[kind].map((value) => ({ kind, name, ...(choices.find((c) => c.value === value) ?? { value, label: value }) })),
  ),
)
const CHIP = 'inline-flex h-[22px] max-w-64 items-center gap-1.5 rounded-sm border border-border bg-background pr-0.5 pl-2'
</script>

<template>
  <div
    role="region"
    aria-label="Active filters"
    class="flex min-h-10 flex-wrap items-center gap-1.5 border-t border-border/60 px-3 py-[7px] text-xs sm:px-4"
  >
    <p role="status" class="mr-1 font-medium tabular-nums">Showing {{ shown }} of {{ pulls.length }}</p>
    <span v-if="text.trim()" :class="CHIP">
      <Search class="size-3 shrink-0 text-muted-foreground" /><span class="truncate">{{ text.trim() }}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        class="size-[18px] rounded-sm text-muted-foreground"
        aria-label="Clear the search"
        @click="text = ''"
        ><X
      /></Button>
    </span>
    <span v-for="f in active" :key="`${f.kind}:${f.value}`" :class="CHIP">
      <span class="text-muted-foreground">{{ f.name }}</span>
      <span v-if="f.color" class="size-1.5 shrink-0 rounded-full" :style="{ backgroundColor: `#${f.color}` }" />
      <span class="truncate">{{ f.label }}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        class="size-[18px] rounded-sm text-muted-foreground"
        :aria-label="`Remove the ${f.name.toLowerCase()} filter ${f.label}`"
        @click="filters = toggleFilter(filters, f.kind, f.value, false)"
        ><X
      /></Button>
    </span>
    <Button variant="ghost" size="xs" class="ml-auto h-[22px] rounded-sm text-xs font-normal" @click="emit('clear')">Clear all</Button>
  </div>
</template>
