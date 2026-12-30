<script setup lang="ts">
import type { TabPlace } from '../../lib/types'

/** A window with its tabs filled in, on top or on the side. */
defineProps<{ place: TabPlace }>()
</script>

<template>
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="1.65" y="2.15" width="12.7" height="11.7" rx="2.6" stroke="currentColor" stroke-width="1.3" />
    <rect v-if="place === 'side'" x="3.6" y="4.1" width="3" height="7.8" rx="1" fill="currentColor" />
    <rect v-else x="3.6" y="4.1" width="8.8" height="2.7" rx="1" fill="currentColor" />
  </svg>
</template>
