<script setup lang="ts">
import { PAGE_HEAD } from '@/components/controls'
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div role="status" aria-label="Loading file" class="flex flex-col gap-3 pr-5 pl-9">
    <div class="-ml-9" :class="PAGE_HEAD"><Skeleton class="-ml-2 h-8 w-36 rounded-lg" /></div>
    <div v-for="n in 26" :key="n" class="flex h-2.5 gap-4">
      <Skeleton class="h-2.5 w-3 shrink-0" />
      <Skeleton v-if="n % 6" class="h-2.5" :style="{ width: `${14 + ((n * 37) % 45)}%`, marginLeft: `${[0, 20, 40, 40, 20][n % 5]}px` }" />
    </div>
  </div>
</template>
