<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { excerpt, type PrFile } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { ROW } from '@/components/controls'
import { Skeleton } from '@/components/ui/skeleton'
import FileIcon from '../icons/FileIcon.vue'
import type { Problem } from '../review/problem'
import FoundFile from './FoundFile.vue'
import FoundLine from './FoundLine.vue'
import SearchTrouble from './SearchTrouble.vue'
import type { Place } from './place'
import type { CodeHit } from './useCodeSearch'

interface Match {
  line: number
  col: number
  text: string
}

const {
  words,
  here,
  at = -1,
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
  /** Every match in the file on screen, or null when none is open as text. */
  here: Match[] | null
  /** The one of them that the find bar is on. */
  at?: number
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
const emit = defineEmits<{ open: [place: Place]; openHit: [place: Place, col?: number]; retry: [] }>()

const LINES_EACH = 3
const NAMES_FIRST = 6
const HERE_FIRST = 50
const HERE_MOST = 2000

const everyName = shallowRef(false)
const everyMatch = shallowRef(false)
watch(
  () => words,
  () => (everyName.value = everyMatch.value = false),
)
const names = computed(() =>
  named.slice(0, everyName.value ? 200 : NAMES_FIRST).map(({ filename }) => ({
    path: filename,
    ...excerpt(nameOf(filename), words.trim().split(/\s+/)[0]!),
  })),
)

const matches = computed(() => (here ?? []).slice(0, everyMatch.value ? HERE_MOST : HERE_FIRST))

const reading = computed(() => hits.some((hit) => !hit.matches))
const results = computed(() => hits.reduce((sum, hit) => sum + (hit.matches?.length ?? 0), 0))
const plural = (n: number, one: string) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const folderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))
</script>

<template>
  <div
    class="-mr-3 -ml-1 h-full overflow-auto mask-b-from-[calc(100%-16px)] pr-3 pb-4 pl-1 text-[13px] [scrollbar-width:thin]"
    data-results
  >
    <section v-if="here" aria-label="In this file">
      <h2 class="flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground">
        In this file <CountBadge v-if="here.length" :count="here.length.toLocaleString()" />
      </h2>
      <p v-if="!here.length" class="px-2.5 text-xs text-muted-foreground">No results.</p>
      <FoundLine
        v-for="(match, i) in matches"
        :key="`${match.line}:${match.col}`"
        flush
        :line="match.line"
        :text="match.text"
        :col="match.col"
        :words="words.trim()"
        :current="i === at"
        @click="emit('openHit', { kind: 'file', path: place.path, line: match.line }, match.col)"
      />
      <button
        v-if="here.length > matches.length && !everyMatch"
        type="button"
        class="flex h-7 items-center rounded-md px-2.5 text-xs text-muted-foreground hover:text-foreground"
        @click="everyMatch = true"
      >
        {{ (here.length - matches.length).toLocaleString() }} more
      </button>
    </section>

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

    <section :aria-label="here ? 'In other files' : 'In the code'">
      <h2 class="flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground">
        {{ here ? 'In other files' : 'In the code' }}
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

      <SearchTrouble
        v-else-if="status === 'error'"
        :problem="problem"
        connect="Connect GitHub to search inside the files."
        @retry="emit('retry')"
      />

      <template v-else>
        <div class="flex flex-col gap-0.5 px-2.5 text-xs text-muted-foreground empty:hidden [&>:last-child]:mb-1.5">
          <p v-if="!hits.length">No results.</p>
          <p v-if="beyond">The first 100 of {{ beyond.toLocaleString() }} files. Add a word to narrow it.</p>
          <p v-if="onlyOn">GitHub searches {{ onlyOn }} only.</p>
        </div>
        <div v-for="hit in hits" :key="hit.path" class="pb-1.5">
          <FoundFile
            :path="hit.path"
            :count="hit.matches?.length"
            @click="emit('openHit', { kind: 'file', path: hit.path, line: hit.matches?.[0]?.line })"
          />
          <Skeleton v-if="!hit.matches" class="my-2 ml-6 h-2.5 w-3/5" />
          <FoundLine
            v-for="match in hit.matches?.slice(0, LINES_EACH)"
            :key="match.line"
            :line="match.line"
            :text="match.text"
            :words="query"
            :current="place.path === hit.path && place.line === match.line"
            @click="emit('openHit', { kind: 'file', path: hit.path, line: match.line })"
          />
        </div>
      </template>
    </section>
  </div>
</template>
