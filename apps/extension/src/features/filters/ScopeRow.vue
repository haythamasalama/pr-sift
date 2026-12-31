<script setup lang="ts">
import { Check } from '@lucide/vue'
import CountBadge from '@/components/CountBadge.vue'

defineProps<{ label: string; count: number; active?: boolean; hint?: string }>()
</script>

<template>
  <button
    type="button"
    :title="hint"
    :aria-pressed="active"
    class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-accent"
    :class="active ? 'ps-chosen font-medium' : ''"
  >
    <Check v-if="active" :size="13" class="shrink-0" />
    <span class="min-w-0 flex-1 truncate">{{ label }}</span>
    <CountBadge :count="count" :on="active" />
  </button>
</template>
