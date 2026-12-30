<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'
import { TRACK, TRACK_ITEM } from '@/components/controls'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const { options, label, name } = defineProps<{
  options: { value: T; label: string; hint?: string; icon?: Component }[]
  label: string
  name: string
}>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <ToggleGroup
    type="single"
    size="sm"
    :spacing="0.5"
    :model-value="model"
    :aria-label="label"
    :class="TRACK"
    @update:model-value="(v) => v && (model = v as T)"
  >
    <ToggleGroupItem
      v-for="o in options"
      :id="`${name}-${o.value}`"
      :key="o.value"
      :value="o.value"
      :title="o.hint"
      :class="[TRACK_ITEM, 'text-[13px] data-[state=on]:border-(color:--edge)']"
    >
      <slot name="icon" :value="o.value"><component :is="o.icon" v-if="o.icon" /></slot>{{ o.label }}
    </ToggleGroupItem>
  </ToggleGroup>
</template>
