<script setup lang="ts">
import type { PullFilterPick } from '@pr-sift/core'
import { usePullList } from './context'

const { by, name } = defineProps<{ by: PullFilterPick; name: string }>()
const { pick } = usePullList()
</script>

<template>
  <!-- Above the title's link, which covers the whole row. -->
  <button
    type="button"
    class="relative z-1 inline-flex shrink-0 cursor-pointer items-center rounded-full outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring/50 dark:hover:brightness-125"
    :aria-label="`Filter by ${name}`"
    @click="pick(by)"
  >
    <slot />
  </button>
</template>
