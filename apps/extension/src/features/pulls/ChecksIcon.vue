<script setup lang="ts">
import { computed } from 'vue'
import { CircleCheck, CircleDotDashed, CircleX } from '@lucide/vue'
import { checksPick, checksPill, type PullItem } from '@pr-sift/core'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import FilterButton from './FilterButton.vue'

const { pull } = defineProps<{ pull: PullItem }>()

// A shape for each result, so it never reads as one more review status.
const ICONS = { success: CircleCheck, danger: CircleX, attention: CircleDotDashed, info: CircleDotDashed, neutral: CircleDotDashed }
const COLORS = {
  success: 'text-success-fg',
  danger: 'text-destructive',
  attention: 'text-attention',
  info: 'text-muted-foreground',
  neutral: 'text-muted-foreground',
}
const checks = computed(() => checksPill(pull))
</script>

<template>
  <Tooltip v-if="checks">
    <TooltipTrigger as-child>
      <FilterButton :by="checksPick(pull)" :name="checks.hint" :class="COLORS[checks.tone]"
        ><component :is="ICONS[checks.tone]" class="size-4"
      /></FilterButton>
    </TooltipTrigger>
    <TooltipContent>{{ checks.hint }}</TooltipContent>
  </Tooltip>
</template>
