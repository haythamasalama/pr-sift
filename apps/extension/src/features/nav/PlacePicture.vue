<script setup lang="ts">
import type { TabPlace } from '../../lib/types'

/** A small drawing of PR Sift with its tabs in that place, in the theme on screen. */
const { place } = defineProps<{ place: TabPlace }>()
</script>

<template>
  <span
    aria-hidden="true"
    class="flex h-8 w-14 shrink-0 gap-[3px] rounded-[min(var(--radius),7px)] border border-(--outline) bg-toolbar p-[3px]"
    :class="place === 'top' ? 'flex-col' : ''"
  >
    <span class="flex shrink-0 gap-0.5" :class="place === 'top' ? '' : 'flex-col'">
      <span
        v-for="i in 3"
        :key="i"
        class="h-[3px] rounded-[min(var(--radius),2px)]"
        :class="[place === 'top' ? 'w-2.5' : 'w-3', i === 1 ? 'bg-muted-foreground' : 'bg-foreground/15']"
      />
    </span>
    <span class="min-h-0 min-w-0 flex-1 rounded-[min(var(--radius),4px)] bg-background inset-ring inset-ring-border" />
  </span>
</template>
