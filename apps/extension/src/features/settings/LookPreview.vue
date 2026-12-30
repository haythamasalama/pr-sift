<script setup lang="ts">
import AppearancePreview from './AppearancePreview.vue'
import TreePreview from './TreePreview.vue'

const { indent, guides } = defineProps<{ indent: number; guides: boolean }>()
</script>

<template>
  <div class="grid grid-cols-[9.75rem_minmax(0,1fr)] overflow-hidden">
    <div class="border-r bg-muted/40"><TreePreview bare :indent="indent" :guides="guides" /></div>
    <AppearancePreview bare />
  </div>
</template>
