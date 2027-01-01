<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import type { PrFile } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import FoundFile from '../code/FoundFile.vue'
import FoundLine from '../code/FoundLine.vue'
import FoundNames from '../code/FoundNames.vue'
import type { FileMatch } from '../diff/found'
import type { DiffHit } from './useDiffSearch'

/** What the box over the files found: names first, then the lines of the changes. */
const {
  words,
  named,
  hits,
  hiddenHits = [],
  unread = [],
  unlisted = 0,
  only = '',
  now,
} = defineProps<{
  words: string
  named: PrFile[]
  /** Null while there is too little to look for. */
  hits: DiffHit[] | null
  /** The same in the files that a filter hides. */
  hiddenHits?: DiffHit[]
  /** Files with changes that could not be looked in. */
  unread?: string[]
  /** How many more files there are than GitHub lists. */
  unlisted?: number
  /** The commits on screen, when it is not the whole pull request. */
  only?: string
  /** The match on screen. */
  now: FileMatch | null
}>()
const emit = defineEmits<{ open: [path: string]; openHit: [match: FileMatch] }>()

const LINES_EACH = 5
const FILES_EACH = 200
const unfolded = shallowRef<ReadonlySet<string>>(new Set())
const most = shallowRef(FILES_EACH)
const unreadOpen = shallowRef(false)
watch(
  () => words,
  () => {
    unfolded.value = new Set()
    most.value = FILES_EACH
  },
)
/** A line is there once, however often it has the words. */
const withLines = (hit: DiffHit) => {
  const lines = hit.matches.filter((match, i) => match.row !== hit.matches[i - 1]?.row)
  return { ...hit, lines, shown: unfolded.value.has(hit.path) ? lines : lines.slice(0, LINES_EACH) }
}
const groups = computed(() =>
  [
    { title: only ? `In ${only}` : 'In the changes', hits: hits ?? [] },
    { title: 'In files your filters hide', hits: hiddenHits },
  ]
    .filter((group, i) => !i || group.hits.length)
    .map((group) => ({
      ...group,
      total: group.hits.reduce((sum, hit) => sum + hit.matches.length, 0),
      files: group.hits.slice(0, most.value).map(withLines),
    })),
)
const unreadCount = computed(() => unread.length + unlisted)
const isNow = (match: FileMatch) => now?.path === match.path && now.row === match.row
const MORE = 'flex h-6 items-center rounded-md pr-2 text-xs text-muted-foreground hover:text-foreground'
</script>

<template>
  <div
    class="-mr-3 -ml-1 h-full overflow-auto mask-b-from-[calc(100%-16px)] pr-3 pb-4 pl-1 text-[13px] [scrollbar-width:thin]"
    data-results
  >
    <FoundNames :words="words" :files="named" @open="emit('open', $event)" />

    <section v-for="(group, i) in groups" :key="group.title" :aria-label="group.title">
      <h2 class="flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground">
        <span class="truncate">{{ group.title }}</span>
        <template v-if="group.hits.length">
          <CountBadge :count="group.total.toLocaleString()" />
          <span class="shrink-0 font-normal"
            >in {{ group.hits.length.toLocaleString() }} {{ group.hits.length === 1 ? 'file' : 'files' }}</span
          >
        </template>
      </h2>
      <template v-if="!i">
        <p v-if="!hits" class="px-2.5 text-xs text-muted-foreground">Type one more letter to look inside the files.</p>
        <p v-else-if="!hits.length" class="px-2.5 text-xs text-muted-foreground">No results in the changed lines.</p>
        <div v-if="hits && unreadCount" class="pb-1.5" data-unread>
          <button type="button" :class="[MORE, 'px-2.5']" :aria-expanded="unreadOpen" @click="unreadOpen = !unreadOpen">
            {{ unreadCount.toLocaleString() }} {{ unreadCount === 1 ? 'file' : 'files' }} could not be searched
          </button>
          <template v-if="unreadOpen">
            <FoundFile v-for="path in unread" :key="path" :path="path" @click="emit('open', path)" />
            <p v-if="unlisted" class="px-2.5 text-xs text-muted-foreground">{{ unlisted.toLocaleString() }} that GitHub does not list</p>
          </template>
        </div>
      </template>
      <div v-for="hit in group.files" :key="hit.path" class="pb-1.5">
        <FoundFile :path="hit.path" :count="hit.matches.length" @click="emit('openHit', hit.matches[0]!)" />
        <FoundLine
          v-for="match in hit.shown"
          :key="match.row"
          :line="match.line"
          :text="match.text"
          :col="match.col"
          :words="words.trim()"
          :change="match.kind"
          :current="isNow(match)"
          @click="emit('openHit', match)"
        />
        <button
          v-if="hit.lines.length > hit.shown.length"
          type="button"
          :class="[MORE, 'pl-7']"
          @click="unfolded = new Set([...unfolded, hit.path])"
        >
          {{ (hit.lines.length - hit.shown.length).toLocaleString() }} more
        </button>
      </div>
      <button v-if="group.hits.length > group.files.length" type="button" :class="[MORE, 'px-2.5']" @click="most += FILES_EACH">
        {{ (group.hits.length - group.files.length).toLocaleString() }} more files
      </button>
    </section>
  </div>
</template>
