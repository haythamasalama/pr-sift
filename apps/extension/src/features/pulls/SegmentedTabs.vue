<script setup lang="ts" generic="T extends string">
import { Badge } from '@/components/ui/badge'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { COUNT, TRACK, TRACK_ITEM } from './controls'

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
    <ToggleGroupItem
      v-for="o in options"
      :key="o.value"
      :value="o.value"
      :class="[TRACK_ITEM, 'gap-1.5 text-muted-foreground data-[state=on]:text-foreground']"
    >
      {{ o.label
      }}<Badge
        v-if="o.count !== undefined"
        variant="secondary"
        :class="[COUNT, 'bg-foreground/8 text-muted-foreground in-data-[state=on]:bg-primary in-data-[state=on]:text-primary-foreground']"
        >{{ o.count }}</Badge
      >
    </ToggleGroupItem>
  </ToggleGroup>
</template>
