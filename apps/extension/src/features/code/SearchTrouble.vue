<script setup lang="ts">
import { computed } from 'vue'
import { KeyRound, RefreshCw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { openOptions } from '../../lib/extension'
import type { Problem } from '../review/problem'
import { searchTrouble } from './trouble'

const { problem, connect } = defineProps<{ problem: Problem | null; connect: string }>()
const emit = defineEmits<{ retry: [] }>()
const trouble = computed(() => searchTrouble(problem, connect))
</script>

<template>
  <div role="alert" class="flex flex-col items-start gap-2.5 px-2.5 text-xs text-muted-foreground">
    <p>{{ trouble.text }}</p>
    <Button v-if="trouble.fix" size="sm" @click="openOptions('token')"><KeyRound /> {{ trouble.fix }}</Button>
    <Button v-else-if="trouble.retry" size="sm" variant="outline" @click="emit('retry')"><RefreshCw /> Try again</Button>
  </div>
</template>
