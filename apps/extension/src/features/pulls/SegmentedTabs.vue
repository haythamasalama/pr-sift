<script setup lang="ts" generic="T extends string">
import { Badge } from '@/components/ui/badge'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

defineProps<{ options: { value: T; label: string; count?: number }[]; label: string }>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <ToggleGroup
    type="single"
    size="sm"
    :spacing="0.5"
    class="max-w-full shrink-0 overflow-x-auto [scrollbar-width:none]"
    :model-value="model"
    :aria-label="label"
    @update:model-value="(v) => v && (model = v as T)"
  >
    <ToggleGroupItem v-for="o in options" :key="o.value" :value="o.value" class="text-xs">
      {{ o.label }}<Badge v-if="o.count !== undefined" variant="secondary" class="ml-0.5 min-w-5 px-1.5 tabular-nums">{{ o.count }}</Badge>
    </ToggleGroupItem>
  </ToggleGroup>
</template>
