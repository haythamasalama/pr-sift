<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'

const TITLES = ['w-[62%]', 'w-[48%]', 'w-[70%]', 'w-[54%]', 'w-[40%]', 'w-[58%]', 'w-[45%]', 'w-[66%]']
</script>

<template>
  <div role="status" aria-label="Loading pull requests" class="@container overflow-hidden rounded-lg border border-border">
    <div class="flex h-9 items-center gap-4 border-b border-border px-4">
      <Skeleton class="size-4" />
      <Skeleton class="h-2.5 w-28" />
      <span class="flex-1" />
      <span class="flex w-6 justify-center @max-3xl:hidden"><Skeleton class="h-2.5 w-4" /></span>
      <span class="w-36 @max-3xl:hidden"><Skeleton class="h-2.5 w-12" /></span>
      <span class="flex w-64 justify-end @max-3xl:hidden @5xl:w-[21rem]"><Skeleton class="h-2.5 w-14" /></span>
    </div>
    <div v-for="title in TITLES" :key="title" class="flex h-[61px] items-center gap-4 border-t border-border px-4 first-of-type:border-t-0">
      <Skeleton class="size-4" />
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton class="h-3.5" :class="title" />
        <div class="flex items-center gap-2">
          <Skeleton class="h-2.5 w-10" />
          <Skeleton class="size-4 rounded-full" />
          <Skeleton class="h-2.5 w-20" />
          <Skeleton class="h-2.5 w-14" />
        </div>
      </div>
      <div class="flex w-6 justify-center @max-3xl:hidden"><Skeleton class="size-4 rounded-full" /></div>
      <div class="w-36 @max-3xl:hidden"><Skeleton class="h-5 w-[74px]" /></div>
      <div class="flex w-64 justify-end @max-3xl:hidden @5xl:w-[21rem]"><Skeleton class="h-8 w-28" /></div>
    </div>
  </div>
</template>
