<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

const TREE = [
  [0, 90],
  [1, 120],
  [1, 96],
  [0, 70],
  [1, 84],
  [2, 130],
  [2, 110],
  [2, 140],
  [1, 76],
  [2, 120],
  [0, 100],
  [1, 150],
  [0, 84],
] as const
</script>

<template>
  <div role="status" aria-label="Loading files" class="flex min-h-0 flex-1 flex-col overflow-hidden px-1.5">
    <div class="flex h-[34px] shrink-0 items-center gap-3"><Skeleton class="h-3 w-16" /><Skeleton class="h-3 w-12" /></div>
    <div
      v-for="([depth, width], i) in TREE"
      :key="i"
      class="flex h-[30px] shrink-0 items-center gap-2"
      :style="{ paddingLeft: `${depth * 16}px` }"
    >
      <Skeleton class="size-3.5 rounded-sm" /><Skeleton class="h-3" :style="{ width: `${width}px` }" />
    </div>
  </div>
</template>
