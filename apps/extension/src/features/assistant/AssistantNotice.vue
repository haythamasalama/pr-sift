<script setup lang="ts">
import { computed } from 'vue'
import { ListFilter, Undo2, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import McpMark from '../../components/McpMark.vue'
import type { AssistantResult } from './useAssistant'

const { result, showing = false } = defineProps<{ result: AssistantResult; showing?: boolean }>()
const emit = defineEmits<{ toggleOnly: []; undo: []; dismiss: [] }>()

const title = computed(() => {
  const n = result.count
  const files = `${n} file${n === 1 ? '' : 's'}`
  return {
    viewed: `${files} marked viewed`,
    unviewed: `${files} marked not viewed`,
    files: `Showing ${files}`,
    notes: `${n} note${n === 1 ? '' : 's'} added`,
  }[result.kind]
})
const detail = computed(() => (result.kind === 'notes' ? 'Private, only you see them' : result.reason))
const canUndo = computed(() => result.kind === 'viewed' || result.kind === 'unviewed')
</script>

<template>
  <div role="status" class="flex items-center gap-3 border-b bg-muted px-3 py-2 text-xs sm:px-4">
    <McpMark class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 leading-5">
      <span class="font-semibold text-foreground tabular-nums">{{ title }}</span>
      <span v-if="detail" class="truncate text-muted-foreground">{{ detail }}</span>
    </div>
    <Button size="sm" variant="outline" class="shrink-0" :aria-pressed="showing" @click="emit('toggleOnly')">
      <ListFilter /> {{ showing ? 'Show all files' : 'Show only these' }}
    </Button>
    <Button v-if="canUndo" size="sm" variant="outline" class="shrink-0" @click="emit('undo')"><Undo2 /> Undo</Button>
    <Button variant="ghost" size="icon-sm" class="shrink-0" aria-label="Close" @click="emit('dismiss')"><X /></Button>
  </div>
</template>
