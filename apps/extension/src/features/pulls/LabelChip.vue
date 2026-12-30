<script setup lang="ts">
import type { PullLabel } from '@pr-sift/core'

defineProps<{ label: PullLabel }>()
</script>

<template>
  <!-- The label's own colour, mixed toward the text colour so it reads in light and dark and in every style. -->
  <span
    class="inline-flex h-[22px] shrink-0 items-center rounded-full border border-[color-mix(in_srgb,var(--label)_44%,transparent)] bg-[color-mix(in_srgb,var(--label)_17%,transparent)] px-[9px] text-xs font-medium text-[color-mix(in_srgb,var(--label)_55%,var(--foreground))]"
    :style="{ '--label': `#${label.color}` }"
    >{{ label.name }}</span
  >
</template>
