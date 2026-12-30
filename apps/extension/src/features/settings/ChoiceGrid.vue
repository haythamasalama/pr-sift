<script setup lang="ts" generic="T extends string">
import { nextTick, useTemplateRef } from 'vue'

/** Every choice in view, in two columns that each read from top to bottom, with a sample beside its name. */
const { options, label } = defineProps<{ options: readonly { value: T; label: string }[]; label: string }>()
const model = defineModel<T>({ required: true })
defineSlots<{ sample(props: { value: T }): unknown }>()

const grid = useTemplateRef<HTMLElement>('grid')
async function move(by: number) {
  const at = options.findIndex((o) => o.value === model.value)
  model.value = options[(at + by + options.length) % options.length]!.value
  await nextTick()
  grid.value?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
}
</script>

<template>
  <div
    ref="grid"
    role="radiogroup"
    :aria-label="label"
    class="settings-choices"
    :style="{ '--rows': Math.ceil(options.length / 2) }"
    @keydown.up.prevent="move(-1)"
    @keydown.left.prevent="move(-1)"
    @keydown.down.prevent="move(1)"
    @keydown.right.prevent="move(1)"
  >
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="model === o.value"
      :tabindex="model === o.value ? 0 : -1"
      @click="model = o.value"
    >
      <slot name="sample" :value="o.value" /><span>{{ o.label }}</span>
    </button>
  </div>
</template>
