<script setup lang="ts">
import { computed, type Component } from 'vue'
import { CircleAlert, CloudAlert, RefreshCw, WifiOff } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import type { ConnectionFailure } from '../../lib/net'

const { failure, error, what = 'review' } = defineProps<{ failure: ConnectionFailure | null; error: string; what?: 'review' | 'list' }>()
const emit = defineEmits<{ retry: [] }>()

interface Problem {
  icon: Component
  title: string
  text: string
}

const UNREACHABLE: Problem = {
  icon: CloudAlert,
  title: 'Could not reach GitHub',
  text: `Check your internet connection. PR Sift keeps trying and opens the ${what} once it gets through.`,
}
const CONNECTION: Record<ConnectionFailure, Problem> = {
  offline: {
    icon: WifiOff,
    title: 'No internet connection',
    text: `Check your connection. The ${what} opens by itself once you are back online.`,
  },
  timeout: {
    icon: CloudAlert,
    title: 'GitHub is taking too long to answer',
    text: `Your connection may be slow. PR Sift keeps trying and opens the ${what} once it gets through.`,
  },
  network: UNREACHABLE,
  interrupted: UNREACHABLE,
}

const problem = computed<Problem>(() =>
  failure
    ? CONNECTION[failure]
    : { icon: CircleAlert, title: what === 'list' ? 'Could not load the pull requests' : 'Could not load this pull request', text: error },
)
</script>

<template>
  <Empty role="alert" class="mx-auto mt-16 max-w-md flex-none border-0">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <component :is="problem.icon" :class="failure ? 'text-attention' : 'text-destructive'" />
      </EmptyMedia>
      <EmptyTitle class="text-sm">{{ problem.title }}</EmptyTitle>
      <EmptyDescription class="break-words">{{ problem.text }}</EmptyDescription>
    </EmptyHeader>
    <Button variant="outline" @click="emit('retry')"><RefreshCw /> Try again</Button>
  </Empty>
</template>
