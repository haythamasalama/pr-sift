<script setup lang="ts" generic="T extends string">
import { TRACK, TRACK_ITEM } from '@/components/controls'
import CountBadge from '../../components/CountBadge.vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

defineProps<{ options: { value: T; label: string; count?: number }[]; label: string }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <ToggleGroup
    type="single"
    size="sm"
    :spacing="0.5"
    :class="[TRACK, 'max-w-full shrink-0 overflow-x-auto [scrollbar-width:none]']"
    :model-value="model"
    :aria-label="label"
    @update:model-value="(v) => v && (model = v as T)"
  >
    <ToggleGroupItem v-for="o in options" :key="o.value" :value="o.value" :class="[TRACK_ITEM, 'h-[30px] gap-2 pr-2 pl-3 text-[13px]']">
      {{ o.label }} <CountBadge v-if="o.count !== undefined" :count="o.count" :on="o.value === model" />
    </ToggleGroupItem>
  </ToggleGroup>
</template>
