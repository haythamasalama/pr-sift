<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

/** Whether saved filters are on their way. */
defineProps<{ saved: boolean }>()
</script>

<template>
  <div role="status" aria-label="Loading filters" class="flex h-[43px] shrink-0 items-center gap-1.5 overflow-hidden border-b px-3">
    <Skeleton v-for="(w, i) in [44, 48, 62, 46]" :key="i" class="h-6 shrink-0 rounded-md" :style="{ width: `${w}px` }" />
    <Skeleton v-for="i in 2" :key="i" class="h-6 w-10 shrink-0 rounded-md" />
    <Skeleton v-if="saved" class="h-7 w-72 shrink-0 rounded-lg" />
    <Skeleton class="ml-auto h-7 w-[70px] shrink-0 rounded-lg" />
    <Skeleton class="h-7 w-20 shrink-0 rounded-md" />
  </div>
</template>
