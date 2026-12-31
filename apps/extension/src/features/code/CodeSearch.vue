<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { KeyRound, RefreshCw } from '@lucide/vue'
import { excerpt, type PrFile } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { ROW } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { openOptions } from '../../lib/extension'
import FileIcon from '../icons/FileIcon.vue'
import type { Problem } from '../review/problem'
import type { Place } from './place'
import type { CodeHit } from './useCodeSearch'

const {
  words,
  named,
  hits,
  status,
  problem,
  query,
  place,
  beyond = 0,
  onlyOn = '',
} = defineProps<{
  /** What is typed in the box. */
  words: string
  /** Files with that in their name or path. */
  named: PrFile[]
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
const emit = defineEmits<{ open: [place: Place]; openHit: [place: Place]; retry: [] }>()

const LINES_EACH = 3
const NAMES_FIRST = 6

const everyName = shallowRef(false)
watch(
  () => words,
  () => (everyName.value = false),
)
const names = computed(() =>
  named.slice(0, everyName.value ? 200 : NAMES_FIRST).map(({ filename }) => ({
    path: filename,
    ...excerpt(nameOf(filename), words.trim().split(/\s+/)[0]!),
  })),
)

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
  <div
    class="-mr-3 -ml-1 h-full overflow-auto mask-b-from-[calc(100%-16px)] pr-3 pb-4 pl-1 text-[13px] [scrollbar-width:thin]"
    data-results
  >
    <section v-if="named.length" aria-label="Files">
      <h2 class="flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground">
        Files <CountBadge :count="named.length.toLocaleString()" />
      </h2>
      <button
        v-for="name in names"
        :key="name.path"
        type="button"
        data-name
        :class="[ROW, 'gap-2 px-2.5', place.path === name.path ? 'ps-chosen hover:bg-chosen' : '']"
        :title="name.path"
        @click="emit('open', { kind: 'file', path: name.path })"
      >
        <FileIcon :path="name.path" />
        <span class="max-w-[75%] shrink-0 truncate"
          >{{ name.before
          }}<mark v-if="name.match" class="rounded-[min(var(--radius),2px)] bg-attention/30 text-inherit">{{ name.match }}</mark
          >{{ name.after }}</span
        >
        <span class="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">{{ folderOf(name.path) }}</span>
      </button>
      <button
        v-if="named.length > names.length && !everyName"
        type="button"
        class="flex h-7 items-center rounded-md pr-2 pl-8 text-xs text-muted-foreground hover:text-foreground"
        @click="everyName = true"
      >
        {{ (named.length - names.length).toLocaleString() }} more
      </button>
    </section>

    <section aria-label="In the code">
      <h2 class="flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground">
        In the code
        <Skeleton v-if="status === 'loading' || (status === 'ready' && reading)" class="h-2.5 w-20" />
        <template v-else-if="status === 'ready' && hits.length">
          <CountBadge :count="results.toLocaleString()" /> <span class="font-normal">in {{ plural(hits.length, 'file') }}</span>
        </template>
      </h2>

      <p v-if="status === 'idle'" class="px-2.5 text-xs text-muted-foreground">Type one more letter to look inside the files.</p>

      <div v-else-if="status === 'loading'" role="status" aria-label="Searching" class="flex flex-col gap-3 px-2.5 py-1.5">
        <div v-for="n in 4" :key="n" class="flex flex-col gap-2.5">
          <div class="flex items-center gap-2">
            <Skeleton class="size-3.5" /><Skeleton class="h-3" :style="{ width: `${28 + ((n * 23) % 30)}%` }" />
          </div>
          <Skeleton v-for="m in 2" :key="m" class="ml-6 h-2.5" :style="{ width: `${40 + ((n * 31 + m * 17) % 40)}%` }" />
        </div>
      </div>

      <div v-else-if="status === 'error'" role="alert" class="flex flex-col items-start gap-2.5 px-2.5 text-xs text-muted-foreground">
        <p>{{ trouble.text }}</p>
        <Button v-if="trouble.fix" size="sm" @click="openOptions('token')"><KeyRound /> {{ trouble.fix }}</Button>
        <Button v-else-if="trouble.retry" size="sm" variant="outline" @click="emit('retry')"><RefreshCw /> Try again</Button>
      </div>

      <template v-else>
        <div class="flex flex-col gap-0.5 px-2.5 text-xs text-muted-foreground empty:hidden [&>:last-child]:mb-1.5">
          <p v-if="!hits.length">No results.</p>
          <p v-if="beyond">The first 100 of {{ beyond.toLocaleString() }} files. Add a word to narrow it.</p>
          <p v-if="onlyOn">GitHub searches {{ onlyOn }} only.</p>
        </div>
        <div v-for="hit in shown" :key="hit.path" class="pb-1.5">
          <button
            type="button"
            :class="[ROW, 'gap-2 px-2.5']"
            :title="hit.path"
            @click="emit('openHit', { kind: 'file', path: hit.path, line: hit.matches?.[0]?.line })"
          >
            <FileIcon :path="hit.path" />
            <span class="max-w-[75%] shrink-0 truncate font-medium">{{ nameOf(hit.path) }}</span>
            <span class="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">{{ folderOf(hit.path) }}</span>
            <CountBadge v-if="hit.matches?.length" :count="hit.matches.length" />
          </button>
          <Skeleton v-if="!hit.matches" class="my-2 ml-6 h-2.5 w-3/5" />
          <button
            v-for="l in hit.lines"
            :key="l.line"
            type="button"
            class="flex h-6 w-full items-center gap-2.5 overflow-hidden rounded-md pr-2 pl-7 text-left font-mono text-[11px] whitespace-pre"
            :class="place.path === hit.path && place.line === l.line ? 'ps-chosen' : 'hover:bg-accent'"
            @click="emit('openHit', { kind: 'file', path: hit.path, line: l.line })"
          >
            <span class="min-w-[3ch] shrink-0 text-right text-muted-foreground">{{ l.line }}</span>
            <span class="truncate"
              >{{ l.before }}<mark class="rounded-[min(var(--radius),2px)] bg-attention/30 text-inherit">{{ l.match }}</mark
              >{{ l.after }}</span
            >
          </button>
        </div>
      </template>
    </section>
  </div>
</template>
