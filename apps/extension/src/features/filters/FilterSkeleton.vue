<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

/** Whether a row of saved filters is on its way. */
defineProps<{ saved: boolean }>()
</script>

<template>
  <div
    role="status"
    aria-label="Loading filters"
    class="flex shrink-0 gap-1.5 border-b px-3 pb-2"
    :class="saved ? 'flex-col' : 'items-center'"
  >
    <div class="flex h-[30px] items-center gap-1.5 overflow-hidden">
      <Skeleton v-for="(w, i) in [64, 72, 84, 56, 60, 78]" :key="i" class="h-7 shrink-0 rounded-md" :style="{ width: `${w}px` }" />
    </div>
    <div class="flex h-8 grow items-center gap-2 overflow-hidden">
      <Skeleton v-if="saved" class="h-8 w-72 shrink-0 rounded-lg" />
      <Skeleton class="ml-auto h-7 w-24 shrink-0 rounded-md" />
      <Skeleton class="h-7 w-20 shrink-0 rounded-md" />
    </div>
  </div>
</template>
