<script setup lang="ts">
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from '@/components/ui/field'

const {
  label,
  description,
  controlId,
  stacked = false,
} = defineProps<{
  label: string
  description?: string
  controlId?: string
  stacked?: boolean
}>()
</script>

<template>
  <Field
    :orientation="stacked ? 'vertical' : 'horizontal'"
    class="py-3"
    :class="[
      stacked ? 'gap-2.5' : 'flex-wrap gap-x-4 gap-y-2',
      !stacked && !description && !$slots.description ? 'has-[>[data-slot=field-content]]:items-center' : '',
    ]"
  >
    <FieldContent :class="description || $slots.description ? 'min-w-40' : 'min-w-28'">
      <div class="flex items-center gap-2">
        <FieldLabel v-if="controlId" :for="controlId" class="text-[13px]">{{ label }}</FieldLabel>
        <FieldTitle v-else class="text-[13px]">{{ label }}</FieldTitle>
        <slot name="mark" />
      </div>
      <FieldDescription v-if="description || $slots.description" class="text-xs">
        <slot name="description">{{ description }}</slot>
      </FieldDescription>
    </FieldContent>
    <slot />
  </Field>
</template>
