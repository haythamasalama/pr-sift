<script setup lang="ts">
/** How many there are, beside a name. `on` is for the name that is chosen. */
const { count, on = false } = defineProps<{ count: number; on?: boolean }>()
</script>

<template>
  <span
    class="relative flex h-[18px] min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums"
    :class="on ? 'bg-primary text-primary-foreground' : 'bg-foreground/10 text-foreground'"
    >{{ count }}</span
  >
</template>
