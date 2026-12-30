<script setup lang="ts">
import { CHIP, CHIP_ON } from '@/components/controls'
import CountBadge from '@/components/CountBadge.vue'
import { Button } from '@/components/ui/button'

defineProps<{ label: string; count?: number; active?: boolean; hint?: string }>()
</script>

<template>
  <Button size="xs" variant="outline" :aria-pressed="active" :title="hint" :class="[CHIP, active ? CHIP_ON : '']">
    <span class="truncate">{{ label }}</span>
    <CountBadge v-if="count !== undefined" :count="count" :hued="active" />
  </Button>
</template>
