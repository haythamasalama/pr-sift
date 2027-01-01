<script setup lang="ts">
import { X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import PullRequestMark from '../../components/PullRequestMark.vue'
import ProgressRing from '../review/ProgressRing.vue'
import { shortTitle, type OpenTab } from './tabItems'

/** The side that has no tab yet. */
const { tabs } = defineProps<{ tabs: OpenTab[] }>()
const emit = defineEmits<{ choose: [tab: OpenTab]; pulls: []; close: [] }>()
</script>

<template>
  <section aria-label="Choose a tab for this side" class="absolute inset-0 flex justify-center overflow-auto bg-background px-6 pt-32 pb-6">
    <Button
      variant="ghost"
      size="icon"
      class="absolute top-2 right-2.5 size-[30px] text-muted-foreground"
      aria-label="Close this side"
      title="Close this side"
      @click="emit('close')"
      ><X
    /></Button>
    <div class="flex h-fit w-full max-w-[420px] flex-col">
      <h2 class="px-2.5 pb-2 text-sm font-semibold">{{ tabs.length ? 'Choose a tab for this side' : 'No other tab is open' }}</h2>
      <Button
        v-for="tab in tabs"
        :key="tab.key"
        variant="ghost"
        class="h-10 w-full justify-start gap-2.5 px-2.5 text-[13px] font-medium"
        @click="emit('choose', tab)"
      >
        <ProgressRing small :done="tab.done" :total="tab.total" />
        <span class="shrink-0 tabular-nums">{{ tab.number }}</span>
        <span class="truncate font-normal text-muted-foreground">{{ shortTitle(tab.title) }}</span>
      </Button>
      <Button
        variant="ghost"
        class="h-10 w-full justify-start gap-2.5 px-2.5 text-[13px] font-medium"
        title="What you open there comes to this side"
        @click="emit('pulls')"
        ><PullRequestMark class="size-[18px] text-muted-foreground" />Pick from pull requests</Button
      >
    </div>
  </section>
</template>
