<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { StatusAction, StatusBar, StatusTone } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import NoticeBar from '@/components/NoticeBar.vue'

const { bar, canAct } = defineProps<{ bar: StatusBar; canAct: boolean }>()
const emit = defineEmits<{ act: [action: StatusAction, done: (error?: string) => void] }>()

const TONE_DOT: Record<StatusTone, string> = {
  danger: 'bg-destructive',
  attention: 'bg-attention',
  success: 'bg-success',
  muted: 'bg-muted-foreground',
  merged: 'bg-merged',
}

const BUTTONS: Partial<Record<StatusAction, string>> = {
  'update-branch': 'Update branch',
  'ready-for-review': 'Ready for review',
  'delete-branch': 'Delete branch',
  reopen: 'Reopen',
  'disable-auto-merge': 'Disable auto-merge',
}

const busy = shallowRef(false)
const error = shallowRef('')
const button = computed(() => (bar.action && canAct ? BUTTONS[bar.action] : undefined))

function run() {
  if (!bar.action || busy.value) return
  busy.value = true
  error.value = ''
  emit('act', bar.action, (message) => {
    busy.value = false
    error.value = message ?? ''
  })
}
</script>

<template>
  <NoticeBar :title="bar.title">
    <template #icon><span class="size-2 rounded-full" :class="TONE_DOT[bar.tone]" /></template>
    <span v-if="error" class="text-destructive">{{ error }}</span>
    <template v-else-if="bar.detail">{{ bar.detail }}</template>
    <template #actions>
      <Button v-if="button" variant="outline" size="xs" :disabled="busy" @click="run"> <Spinner v-if="busy" />{{ button }} </Button>
    </template>
  </NoticeBar>
</template>
