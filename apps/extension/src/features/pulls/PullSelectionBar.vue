<script setup lang="ts">
import { computed } from 'vue'
import { Check, GitMerge, GitPullRequestClosed, Tag, X } from '@lucide/vue'
import type { PullItem } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { Button } from '@/components/ui/button'
import LabelPicker from './LabelPicker.vue'

/** How many of the ticked rows each action works on. */
const { pulls, approve, merge, close } = defineProps<{ pulls: PullItem[]; approve: number; merge: number; close: number }>()
const emit = defineEmits<{ approve: []; merge: []; close: []; clear: [] }>()

const count = computed(() => pulls.length)
// A label belongs to one repository, so one list of them can't serve rows from several.
const labelProblem = computed(() => {
  if (new Set(pulls.map((pull) => `${pull.owner}/${pull.repo}`)).size > 1)
    return 'Pick pull requests of one repository to change their labels'
  return pulls.every((pull) => pull.canLabel) ? '' : 'You can’t change labels in this repository'
})

// The number shows only when an action leaves some of the ticked rows out.
const some = (n: number) => (n && n < count.value ? n : '')
// All three keep their place, so what a tick can do is always in sight; one that can't be used says why.
const actions = computed(() => [
  {
    name: 'Approve',
    icon: Check,
    n: approve,
    variant: approve ? ('success' as const) : ('outline' as const),
    title: approve ? 'Approve, with a comment if you like' : 'Nothing here for you to approve: your own, a draft, or already approved',
    run: () => emit('approve'),
  },
  {
    name: 'Merge',
    icon: GitMerge,
    n: merge,
    variant: merge && !approve ? ('success' as const) : ('outline' as const),
    title: merge ? 'Merge' : 'GitHub can’t merge any of these right now',
    run: () => emit('merge'),
  },
  {
    name: 'Close',
    icon: GitPullRequestClosed,
    n: close,
    variant: 'outline' as const,
    title: close ? 'Close without merging' : 'You can’t close any of these',
    run: () => emit('close'),
  },
])
</script>

<template>
  <!-- Floats over the list while rows are ticked, so the actions stay in reach. -->
  <div
    role="region"
    aria-label="Selected pull requests"
    class="sticky bottom-2 z-10 mx-auto flex h-12 max-w-full items-center gap-3 rounded-lg border bg-popover pr-2 pl-4 text-sm shadow-overlay"
  >
    <span role="status" class="font-semibold whitespace-nowrap tabular-nums">{{ count }} selected</span>
    <span class="h-5 w-px shrink-0 bg-border" aria-hidden="true" />
    <div class="flex items-center gap-2">
      <span v-for="action in actions" :key="action.name" class="flex" :title="action.title">
        <Button
          :variant="action.variant"
          :disabled="!action.n"
          :class="['px-3 text-[13px]', action.name === 'Close' && action.n ? 'text-destructive hover:text-destructive' : '']"
          @click="action.run"
          ><component :is="action.icon" /> {{ action.name }}
          <CountBadge v-if="some(action.n)" :count="action.n" :filled="action.variant === 'success'"
        /></Button>
      </span>
      <Button v-if="labelProblem" variant="outline" class="px-3 text-[13px]" disabled :title="labelProblem"><Tag /> Labels</Button>
      <LabelPicker v-else :pulls="pulls" side="top">
        <Button variant="outline" class="px-3 text-[13px]"><Tag /> Labels</Button>
      </LabelPicker>
    </div>
    <Button size="icon-sm" variant="ghost" class="text-muted-foreground" aria-label="Clear the selection" @click="emit('clear')"
      ><X
    /></Button>
  </div>
</template>
