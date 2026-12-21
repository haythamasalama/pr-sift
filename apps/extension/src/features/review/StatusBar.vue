<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ExternalLink } from '@lucide/vue'
import type { StatusAction, StatusBar, StatusTone } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import NoticeBar from '@/components/NoticeBar.vue'
import type { PrRef } from '../../lib/types'

const { bar, pr, canAct } = defineProps<{ bar: StatusBar; pr: PrRef; canAct: boolean }>()
const emit = defineEmits<{ act: [action: StatusAction, done: (error?: string) => void] }>()

const TONE_DOT: Record<StatusTone, string> = {
  danger: 'bg-destructive',
  attention: 'bg-attention',
  success: 'bg-success',
  muted: 'bg-muted-foreground',
  merged: 'bg-merged',
}

const LINKS: Partial<Record<StatusAction, { label: string; path: string }>> = {
  'resolve-conflicts': { label: 'Resolve conflicts', path: 'conflicts' },
  'view-checks': { label: 'View checks', path: 'checks' },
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
const link = computed(() => (bar.action ? LINKS[bar.action] : undefined))
const button = computed(() => (bar.action && canAct ? BUTTONS[bar.action] : undefined))
const href = computed(() => (link.value ? `https://github.com/${pr.owner}/${pr.repo}/pull/${pr.number}/${link.value.path}` : ''))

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
      <Button v-if="link" as-child variant="outline" size="xs">
        <a :href="href" target="_blank" rel="noopener noreferrer">{{ link.label }} <ExternalLink /></a>
      </Button>
      <Button v-else-if="button" variant="outline" size="xs" :disabled="busy" @click="run"> <Spinner v-if="busy" />{{ button }} </Button>
    </template>
  </NoticeBar>
</template>
