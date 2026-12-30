<script setup lang="ts">
import { computed } from 'vue'
import { KeyRound, RefreshCw } from '@lucide/vue'
import { excerpt } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { openOptions } from '../../lib/extension'
import FileIcon from '../icons/FileIcon.vue'
import type { Problem } from '../review/problem'
import type { Place } from './place'
import type { CodeHit } from './useCodeSearch'

const {
  hits,
  status,
  problem,
  query,
  place,
  beyond = 0,
  onlyOn = '',
} = defineProps<{
  hits: CodeHit[]
  status: 'idle' | 'loading' | 'ready' | 'error'
  problem: Problem | null
  /** The words the results are for. */
  query: string
  place: Place
  /** Files GitHub found, when it lists fewer. */
  beyond?: number
  /** The only branch GitHub searches, while another one is on screen. */
  onlyOn?: string
}>()
const emit = defineEmits<{ open: [place: Place]; retry: [] }>()

const LINES_EACH = 3

const reading = computed(() => hits.some((hit) => !hit.matches))
const results = computed(() => hits.reduce((sum, hit) => sum + (hit.matches?.length ?? 0), 0))
const plural = (n: number, one: string) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const folderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))
const shown = computed(() =>
  hits.map((hit) => ({
    ...hit,
    lines: (hit.matches ?? []).slice(0, LINES_EACH).map((match) => ({ line: match.line, ...excerpt(match.text, query) })),
  })),
)

const trouble = computed(() => {
  switch (problem?.kind) {
    case 'connect':
      return { text: 'Connect GitHub to search inside the files.', fix: 'Connect GitHub' }
    case 'token':
      return { text: 'Your GitHub token stopped working.', fix: 'Update token' }
    case 'limit':
      return { text: 'GitHub allows 10 code searches a minute. This one runs by itself in a moment.' }
    case 'offline':
    case 'network':
    case 'timeout':
      return { text: 'Could not reach GitHub.', retry: true }
    default:
      return { text: problem?.status === 422 ? 'GitHub can’t search this repository.' : (problem?.detail ?? ''), retry: true }
  }
})
</script>

<template>
  <div class="h-full overflow-auto px-2 pb-2 text-[13px]">
    <p v-if="status === 'idle'" class="px-1.5 py-3 text-xs text-muted-foreground">Type a word to find it in every file.</p>

    <div v-else-if="status === 'loading'" role="status" aria-label="Searching" class="flex flex-col gap-3 px-1.5 py-3">
      <Skeleton class="h-2.5 w-32" />
      <div v-for="n in 5" :key="n" class="flex flex-col gap-2.5">
        <div class="flex items-center gap-2">
          <Skeleton class="size-3.5" /><Skeleton class="h-3" :style="{ width: `${28 + ((n * 23) % 30)}%` }" />
        </div>
        <Skeleton v-for="m in 2" :key="m" class="ml-6 h-2.5" :style="{ width: `${40 + ((n * 31 + m * 17) % 40)}%` }" />
      </div>
    </div>

    <div v-else-if="status === 'error'" role="alert" class="flex flex-col items-start gap-2.5 px-1.5 py-3 text-xs text-muted-foreground">
      <p>{{ trouble.text }}</p>
      <Button v-if="trouble.fix" size="sm" @click="openOptions('token')"><KeyRound /> {{ trouble.fix }}</Button>
      <Button v-else-if="trouble.retry" size="sm" variant="outline" @click="emit('retry')"><RefreshCw /> Try again</Button>
    </div>

    <template v-else>
      <div class="flex min-h-9 flex-col justify-center gap-0.5 px-1.5 py-2 text-xs text-muted-foreground tabular-nums">
        <Skeleton v-if="reading" class="h-2.5 w-32" />
        <p v-else>{{ hits.length ? `${plural(results, 'result')} in ${plural(hits.length, 'file')}` : 'No results.' }}</p>
        <p v-if="beyond">The first 100 of {{ beyond.toLocaleString() }} files. Add a word to narrow it.</p>
        <p v-if="onlyOn">GitHub searches {{ onlyOn }} only.</p>
      </div>
      <div v-for="hit in shown" :key="hit.path" class="pb-1.5">
        <button
          type="button"
          class="flex h-7 w-full items-center gap-1.5 rounded-sm px-1.5 text-left hover:bg-accent"
          :title="hit.path"
          @click="emit('open', { kind: 'file', path: hit.path, line: hit.matches?.[0]?.line })"
        >
          <FileIcon :path="hit.path" />
          <span class="max-w-[75%] shrink-0 truncate font-medium">{{ nameOf(hit.path) }}</span>
          <span class="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">{{ folderOf(hit.path) }}</span>
          <span v-if="hit.matches?.length" class="text-[11px] text-muted-foreground tabular-nums">{{ hit.matches.length }}</span>
        </button>
        <Skeleton v-if="!hit.matches" class="my-2 ml-6 h-2.5 w-3/5" />
        <button
          v-for="l in hit.lines"
          :key="l.line"
          type="button"
          class="flex h-6 w-full items-center gap-2.5 overflow-hidden rounded-sm pr-1.5 pl-6 text-left font-mono text-[11px] whitespace-pre hover:bg-accent"
          :class="place.path === hit.path && place.line === l.line ? 'bg-accent' : ''"
          @click="emit('open', { kind: 'file', path: hit.path, line: l.line })"
        >
          <span class="min-w-[3ch] shrink-0 text-right text-muted-foreground">{{ l.line }}</span>
          <span class="truncate"
            >{{ l.before }}<mark class="rounded-[2px] bg-attention/30 text-inherit">{{ l.match }}</mark
            >{{ l.after }}</span
          >
        </button>
      </div>
    </template>
  </div>
</template>
