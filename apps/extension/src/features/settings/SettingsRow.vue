<script setup lang="ts">
/** One line: a name at the left, and what changes it at the right. The note under the name is only for what has just happened. */
const { label, controlId } = defineProps<{ label: string; controlId?: string }>()
</script>

<template>
  <div class="set-row">
    <div class="set-lab">
      <label v-if="controlId" :for="controlId">{{ label }}</label>
      <span v-else>{{ label }}</span>
      <slot name="note" />
    </div>
    <slot />
  </div>
</template>
