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
const { words, named, hits, now } = defineProps<{
  words: string
  named: PrFile[]
  /** Null while there is too little to look for. */
  hits: DiffHit[] | null
  /** The match on screen. */
  now: FileMatch | null
}>()
const emit = defineEmits<{ open: [path: string]; openHit: [match: FileMatch] }>()

const LINES_EACH = 5
const FILES_MOST = 200
const unfolded = shallowRef<ReadonlySet<string>>(new Set())
watch(
  () => words,
  () => (unfolded.value = new Set()),
)
/** A line is there once, however often it has the words. */
const files = computed(() =>
  (hits ?? []).slice(0, FILES_MOST).map((hit) => {
    const lines = hit.matches.filter((match, i) => match.row !== hit.matches[i - 1]?.row)
    return { ...hit, lines, shown: unfolded.value.has(hit.path) ? lines : lines.slice(0, LINES_EACH) }
  }),
)
const total = computed(() => (hits ?? []).reduce((sum, hit) => sum + hit.matches.length, 0))
const isNow = (match: FileMatch) => now?.path === match.path && now.row === match.row
</script>

<template>
  <div
    class="-mr-3 -ml-1 h-full overflow-auto mask-b-from-[calc(100%-16px)] pr-3 pb-4 pl-1 text-[13px] [scrollbar-width:thin]"
    data-results
  >
    <FoundNames :words="words" :files="named" @open="emit('open', $event)" />

    <section aria-label="In the changes">
      <h2 class="flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground">
        In the changes
        <template v-if="hits?.length">
          <CountBadge :count="total.toLocaleString()" />
          <span class="font-normal">in {{ hits.length.toLocaleString() }} {{ hits.length === 1 ? 'file' : 'files' }}</span>
        </template>
      </h2>
      <p v-if="!hits" class="px-2.5 text-xs text-muted-foreground">Type one more letter to look inside the files.</p>
      <p v-else-if="!hits.length" class="px-2.5 text-xs text-muted-foreground">No results.</p>
      <template v-else>
        <div v-for="hit in files" :key="hit.path" class="pb-1.5">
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
            class="flex h-6 items-center rounded-md pr-2 pl-7 text-xs text-muted-foreground hover:text-foreground"
            @click="unfolded = new Set([...unfolded, hit.path])"
          >
            {{ (hit.lines.length - hit.shown.length).toLocaleString() }} more
          </button>
        </div>
        <p v-if="hits.length > FILES_MOST" class="px-2.5 text-xs text-muted-foreground">
          The first {{ FILES_MOST }} files. Add a word to narrow it.
        </p>
      </template>
    </section>
  </div>
</template>
