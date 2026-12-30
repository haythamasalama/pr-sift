<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

const cards = [6, 9, 4]
</script>

<template>
  <div role="status" aria-label="Loading pull request" class="flex flex-col gap-3 overflow-hidden">
    <div v-for="(lines, i) in cards" :key="i" class="overflow-hidden rounded-xl border">
      <div class="flex h-[42px] items-center gap-3 bg-muted px-3">
        <Skeleton class="size-4 rounded-sm" />
        <Skeleton class="h-3 w-64 max-w-[50%]" />
        <Skeleton class="ml-auto h-3 w-12" />
      </div>
      <div class="flex flex-col gap-3 p-4">
        <Skeleton v-for="n in lines" :key="n" class="h-2.5" :style="{ width: `${40 + ((n * 37 + i * 13) % 55)}%` }" />
      </div>
    </div>
  </div>
</template>
