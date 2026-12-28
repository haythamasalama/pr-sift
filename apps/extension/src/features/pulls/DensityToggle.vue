<script setup lang="ts">
import { Rows2, Rows4 } from '@lucide/vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { PullDensity } from './usePullView'

const model = defineModel<PullDensity>({ required: true })
const DENSITIES = [
  { value: 'comfortable', label: 'Comfortable rows', icon: Rows2 },
  { value: 'compact', label: 'Compact rows', icon: Rows4 },
] as const
</script>

<template>
  <ToggleGroup
    type="single"
    size="sm"
    aria-label="Row height"
    class="h-7 rounded-md border"
    :model-value="model"
    @update:model-value="(v) => v && (model = v as PullDensity)"
  >
    <ToggleGroupItem v-for="d in DENSITIES" :key="d.value" :value="d.value" :aria-label="d.label" :title="d.label" class="h-full px-1.5">
      <component :is="d.icon" />
    </ToggleGroupItem>
  </ToggleGroup>
</template>
