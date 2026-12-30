<script setup lang="ts">
defineProps<{ done: number; total: number }>()
</script>

<template>
  <svg viewBox="0 0 16 16" fill="none" stroke-width="2.5" stroke-linecap="round" class="-rotate-90" aria-hidden="true">
    <circle cx="8" cy="8" r="6.25" class="stroke-foreground/20" />
    <circle
      v-if="done"
      cx="8"
      cy="8"
      r="6.25"
      pathLength="100"
      :stroke-dasharray="`${(done / total) * 100} 100`"
      class="stroke-foreground transition-[stroke-dasharray] duration-300"
    />
  </svg>
</template>
