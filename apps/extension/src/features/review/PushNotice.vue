<script setup lang="ts">
import { computed } from 'vue'
import { ListFilter, RefreshCw, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'

export interface IncomingPush {
  /** New commits since the version on screen, when the commit list can be read. */
  commits?: number
  author?: string
  when?: string
  /** What a refresh will change, once the new version has loaded. */
  files?: { changed: number; added: number; removed: number; viewedChanged: number }
}

export interface AfterRefresh {
  updated: number
  added: number
  removed: number
}

const {
  incoming = null,
  after = null,
  refreshing = false,
  onlyUpdated = false,
} = defineProps<{
  incoming?: IncomingPush | null
  after?: AfterRefresh | null
  refreshing?: boolean
  onlyUpdated?: boolean
}>()
const emit = defineEmits<{ refresh: []; showOnly: []; next: []; dismiss: [] }>()

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const counts = (list: [number, string][]) =>
  list
    .filter(([n]) => n > 0)
    .map(([n, word]) => `${n} ${word}`)
    .join(' · ')

const headline = computed(() => (incoming?.commits ? plural(incoming.commits, 'new commit') : 'New changes pushed'))
const byline = computed(() =>
  incoming?.commits ? [incoming.author && `by ${incoming.author}`, incoming.when].filter(Boolean).join(' · ') : '',
)
// Updated: files you had viewed that changed. Modified: other files that changed.
const incomingCounts = computed(() => {
  const f = incoming?.files
  if (!f) return ''
  return counts([
    [f.viewedChanged, 'updated'],
    [f.changed - f.viewedChanged, 'modified'],
    [f.added, 'new'],
    [f.removed, 'deleted'],
  ])
})
const afterCounts = computed(() =>
  after
    ? counts([
        [after.updated, 'updated'],
        [after.added, 'new'],
        [after.removed, 'deleted'],
      ]) || 'nothing you viewed changed'
    : '',
)
const hasUpdated = computed(() => (after?.updated ?? 0) + (after?.added ?? 0) > 0)
</script>

<template>
  <div v-if="incoming" role="status" class="flex items-center gap-3 border-b bg-accent px-3 py-2 text-xs sm:px-4">
    <RefreshCw class="size-4 shrink-0 text-attention" :class="refreshing ? 'animate-spin' : ''" aria-hidden="true" />
    <p class="min-w-0 flex-1 truncate leading-5">
      <span class="font-medium text-foreground">{{ headline }}</span>
      <template v-if="byline"
        >{{ ' ' }}<span class="text-muted-foreground">{{ byline }}</span></template
      >
      <template v-if="incomingCounts"
        ><span class="mx-2 text-border" aria-hidden="true">|</span><span class="text-foreground">{{ incomingCounts }}</span></template
      >
    </p>
    <Button size="sm" variant="outline" class="shrink-0 gap-2" :disabled="refreshing" aria-keyshortcuts="R" @click="emit('refresh')">
      <span class="relative flex size-2" aria-hidden="true"
        ><span class="absolute inline-flex size-full rounded-full bg-success opacity-60 motion-safe:animate-ping" /><span
          class="relative inline-flex size-2 rounded-full bg-success"
      /></span>
      Refresh
      <kbd class="rounded-[3px] border px-1 font-sans text-[10px] leading-4 text-muted-foreground">R</kbd>
    </Button>
  </div>

  <div v-else-if="after" role="status" class="flex items-center gap-3 border-b bg-sidebar px-3 py-2 text-xs sm:px-4">
    <RefreshCw class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    <p class="min-w-0 flex-1 truncate leading-5">
      <span class="font-medium text-foreground">Up to date</span><span class="mx-2 text-border" aria-hidden="true">|</span
      ><span class="text-muted-foreground">{{ afterCounts }}</span>
    </p>
    <template v-if="hasUpdated">
      <Button size="sm" variant="outline" class="shrink-0" :aria-pressed="onlyUpdated" @click="emit('showOnly')">
        <ListFilter /> {{ onlyUpdated ? 'Show all files' : 'Show only these' }}
      </Button>
      <Button size="sm" variant="outline" class="shrink-0 gap-2" aria-keyshortcuts="U" @click="emit('next')">
        Next updated
        <kbd class="rounded-[3px] border px-1 font-sans text-[10px] leading-4 text-muted-foreground">U</kbd>
      </Button>
    </template>
    <Button variant="ghost" size="icon-sm" class="shrink-0" aria-label="Close" @click="emit('dismiss')"><X /></Button>
  </div>
</template>
