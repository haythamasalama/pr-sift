<script setup lang="ts">
import { GitPullRequestClosed, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'

defineProps<{ count: number }>()
const emit = defineEmits<{ close: []; clear: [] }>()
</script>

<template>
  <!-- Floats over the list while rows are ticked, so the action stays in reach. -->
  <div
    role="region"
    aria-label="Selected pull requests"
    class="sticky bottom-2 z-10 mx-auto flex h-12 max-w-full items-center gap-3 rounded-lg border bg-popover pr-2 pl-4 text-sm shadow-lg"
  >
    <span role="status" class="font-semibold whitespace-nowrap tabular-nums">{{ count }} selected</span>
    <span class="h-5 w-px shrink-0 bg-border" aria-hidden="true" />
    <Button size="sm" variant="destructive" @click="emit('close')"
      ><GitPullRequestClosed /> Close {{ count === 1 ? 'pull request' : `${count} pull requests` }}</Button
    >
    <Button size="icon-sm" variant="ghost" class="text-muted-foreground" aria-label="Clear the selection" @click="emit('clear')"
      ><X
    /></Button>
  </div>
</template>
