<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import {
  Archive,
  CircleX,
  GitBranch,
  GitMerge,
  GitMergeConflict,
  GitPullRequestClosed,
  GitPullRequestDraft,
  ShieldAlert,
  type LucideIcon,
} from '@lucide/vue'
import type { NoticeKind, StatusAction, StatusBar, StatusTone } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import NoticeBar from '@/components/NoticeBar.vue'

const { bar, canAct } = defineProps<{ bar: StatusBar; canAct: boolean }>()
const emit = defineEmits<{ act: [action: StatusAction, done: (error?: string) => void] }>()

/** The state's own icon and colour. Only the icon and the words carry it: the row itself stays plain. */
const ICONS: Partial<Record<NoticeKind, LucideIcon>> = {
  archived: Archive,
  'auto-merge': GitMerge,
  behind: GitBranch,
  blocked: ShieldAlert,
  'checks-failing': CircleX,
  closed: GitPullRequestClosed,
  conflicts: GitMergeConflict,
  draft: GitPullRequestDraft,
  merged: GitMerge,
}
const TONES: Record<StatusTone, string> = {
  danger: 'text-destructive',
  attention: 'text-attention',
  success: 'text-success-fg',
  muted: 'text-foreground',
  merged: 'text-merged',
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
  <NoticeBar :title="bar.title" :tone="TONES[bar.tone]">
    <template #icon><component :is="ICONS[bar.kind]" /></template>
    <span v-if="error" class="text-destructive">{{ error }}</span>
    <template v-else-if="bar.detail">{{ bar.detail }}</template>
    <template #actions>
      <Button v-if="button" variant="outline" size="xs" :disabled="busy" @click="run"> <Spinner v-if="busy" />{{ button }} </Button>
    </template>
  </NoticeBar>
</template>
