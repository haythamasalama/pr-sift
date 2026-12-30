<script setup lang="ts">
import { Button } from '@/components/ui/button'
import { putAway, STEP_IDS } from './startState'
import { useStart } from './useStart'

// Where the first steps wait once they are put away.
const { done, away, learning } = useStart()
</script>

<template>
  <Button v-if="learning && away" variant="ghost" class="shrink-0 gap-2 px-2 text-xs" data-start-button @click="putAway(false)">
    <svg viewBox="0 0 16 16" fill="none" stroke-width="2.5" stroke-linecap="round" class="size-[15px] -rotate-90" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" class="stroke-foreground/20" />
      <circle
        v-if="done.length"
        cx="8"
        cy="8"
        r="6.25"
        pathLength="100"
        :stroke-dasharray="`${(done.length / STEP_IDS.length) * 100} 100`"
        class="stroke-foreground"
      />
    </svg>
    Get started
  </Button>
</template>
