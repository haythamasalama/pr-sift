<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

defineProps<{ compact?: boolean; sidebarWidth: number }>()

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
  <div role="status" aria-label="Loading files" class="flex min-h-0 flex-1 flex-col">
    <div class="flex h-11 items-center gap-1.5 bg-toolbar px-3 sm:px-4">
      <Skeleton class="mr-3 h-[26px] w-20" />
      <Skeleton v-for="(w, i) in [36, 62, 52, 58, 54, 60]" :key="i" class="h-[22px]" :style="{ width: `${w}px` }" />
    </div>
    <div class="flex h-10 items-center gap-1.5 border-y bg-toolbar px-3 sm:px-4">
      <Skeleton v-for="(w, i) in [40, 58, 52, 84]" :key="i" class="h-[22px]" :style="{ width: `${w}px` }" />
    </div>
    <div class="grid min-h-0 flex-1" :style="{ gridTemplateColumns: compact ? '1fr' : `${sidebarWidth}px 1fr` }">
      <aside v-if="!compact" class="flex flex-col overflow-hidden border-r bg-sidebar">
        <div class="flex flex-col gap-2 border-b px-3.5 py-2.5"><Skeleton class="h-7 w-full" /></div>
        <div class="flex flex-col gap-4 px-3.5 py-4">
          <div v-for="([depth, width], i) in TREE" :key="i" class="flex items-center gap-2" :style="{ paddingLeft: `${depth * 16}px` }">
            <Skeleton class="size-3.5 rounded-sm" /><Skeleton class="h-3" :style="{ width: `${width}px` }" />
          </div>
        </div>
      </aside>
      <div class="overflow-hidden p-4">
        <div class="overflow-hidden rounded-lg border">
          <div class="flex h-[38px] items-center border-b bg-muted px-4"><Skeleton class="h-3 w-56 max-w-[50%]" /></div>
          <div class="flex flex-col gap-2.5 px-4 py-3.5">
            <div v-for="n in 26" :key="n" class="flex h-2.5 gap-5">
              <Skeleton class="h-2.5 w-4 shrink-0" />
              <Skeleton
                v-if="n % 6"
                class="h-2.5"
                :style="{ width: `${14 + ((n * 37) % 45)}%`, marginLeft: `${[0, 20, 40, 40, 20][n % 5]}px` }"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
