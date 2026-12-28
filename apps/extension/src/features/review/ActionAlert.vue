<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import type { ActionProblem } from './problem'

const { problem } = defineProps<{ problem: ActionProblem }>()
</script>

<template>
  <!-- Something that may have worked is a caution, not an error. -->
  <Alert :variant="problem.fix === 'github' ? 'default' : 'destructive'" class="py-2">
    <CircleAlert :class="problem.fix === 'github' ? 'text-attention' : ''" />
    <AlertTitle v-if="problem.title" class="line-clamp-none text-xs">{{ problem.title }}</AlertTitle>
    <AlertDescription class="text-xs">{{ problem.text }}</AlertDescription>
  </Alert>
</template>
