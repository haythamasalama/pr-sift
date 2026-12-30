<script setup lang="ts">
import CountBadge from '@/components/CountBadge.vue'
import { Button } from '@/components/ui/button'

defineProps<{ label: string; count?: number; active?: boolean; hint?: string }>()
</script>

<template>
  <Button size="xs" :variant="active ? 'default' : 'outline'" :title="hint">
    <span class="truncate">{{ label }}</span>
    <CountBadge v-if="count !== undefined" :count="count" :filled="active" />
  </Button>
</template>
