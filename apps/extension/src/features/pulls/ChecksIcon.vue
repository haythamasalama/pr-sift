<script setup lang="ts">
import { computed } from 'vue'
import { CircleCheck, CircleDotDashed, CircleX, Minus } from '@lucide/vue'
import { checksPick, checksPill, type PullItem } from '@pr-sift/core'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import FilterButton from './FilterButton.vue'

const { pull } = defineProps<{ pull: PullItem }>()

// A shape for each result, so it never reads as one more review status.
const ICONS = { success: CircleCheck, danger: CircleX, attention: CircleDotDashed, info: CircleDotDashed, neutral: Minus }
const COLORS = {
  success: 'text-success-fg',
  danger: 'text-destructive',
  attention: 'text-attention',
  info: 'text-muted-foreground',
  neutral: 'text-muted-foreground',
}
// A row that ran nothing says so, because an empty cell looks broken.
const checks = computed(() => checksPill(pull) ?? { tone: 'neutral' as const, hint: 'No CI checks ran' })
</script>

<template>
  <Tooltip>
    <TooltipTrigger as-child>
      <FilterButton :by="checksPick(pull)" :name="checks.hint" :class="COLORS[checks.tone]"
        ><component :is="ICONS[checks.tone]" class="size-4"
      /></FilterButton>
    </TooltipTrigger>
    <TooltipContent>{{ checks.hint }}</TooltipContent>
  </Tooltip>
</template>
