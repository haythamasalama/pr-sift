<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const { options, label, name } = defineProps<{
  options: { value: T; label: string; icon?: Component }[]
  label: string
  name: string
}>()
const model = defineModel<T>({ required: true })
</script>

<template>
  <ToggleGroup
    type="single"
    :spacing="0.5"
    :model-value="model"
    :aria-label="label"
    class="set-track set-seg"
    @update:model-value="(v) => v && (model = v as T)"
  >
    <ToggleGroupItem v-for="o in options" :id="`${name}-${o.value}`" :key="o.value" :value="o.value">
      <component :is="o.icon" v-if="o.icon" />{{ o.label }}
    </ToggleGroupItem>
  </ToggleGroup>
</template>
