<script setup lang="ts">
import type { TabPlace } from '../../lib/types'

/** A small drawing of PR Sift with its tabs in that place, in the theme on screen. */
const { place } = defineProps<{ place: TabPlace }>()
</script>

<template>
  <span
    aria-hidden="true"
    class="flex h-[84px] w-full gap-2.5 rounded-xl bg-toolbar p-2.5 inset-ring inset-ring-border"
    :class="place === 'top' ? 'flex-col' : ''"
  >
    <span class="flex shrink-0 gap-1.5" :class="place === 'top' ? '' : 'flex-col'">
      <span
        v-for="i in 3"
        :key="i"
        class="h-2 rounded-[min(var(--radius),4px)]"
        :class="[place === 'top' ? 'w-[30px]' : i === 1 ? 'w-[34px]' : 'w-[28px]', i === 1 ? 'bg-muted-foreground' : 'bg-foreground/15']"
      />
    </span>
    <span class="min-h-0 min-w-0 flex-1 rounded-md bg-background inset-ring inset-ring-border" />
  </span>
</template>
