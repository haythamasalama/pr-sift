<script setup lang="ts">
import { computed } from 'vue'
import { CircleAlert, CircleCheck, ListFilter, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import FileStatusIcon from '../diff/FileStatusIcon.vue'

export interface IncomingPush {
  /** True while the new version and its commits are still loading. */
  pending?: boolean
  /** New commits since the version on screen, when the commit list can be read. */
  commits?: number
  author?: string
  when?: string
  /** What a refresh will change, once the new version has loaded. */
  files?: { changed: number; added: number; removed: number; viewedChanged: number }
}

export interface AfterRefresh {
  updated: number
  modified?: number
  added: number
  removed: number
}

type Kind = 'changed since last view' | 'modified' | 'added' | 'deleted'
interface Count {
  kind: Kind
  n: number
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

const STATUS: Record<Kind, string> = {
  'changed since last view': '',
  modified: 'modified',
  added: 'added',
  deleted: 'removed',
}
const TITLE: Record<Kind, string> = {
  'changed since last view': 'Files you had marked viewed that changed',
  modified: 'Other files that changed',
  added: 'Files added to the pull request',
  deleted: 'Files removed from the pull request',
}

const nonZero = (list: Count[]) => list.filter((c) => c.n > 0)

// Changed since last view: files you had viewed that changed. Modified: other files that changed.
const incomingCounts = computed(() => {
  const f = incoming?.files
  if (!f) return []
  return nonZero([
    { kind: 'changed since last view', n: f.viewedChanged },
    { kind: 'modified', n: f.changed - f.viewedChanged },
    { kind: 'added', n: f.added },
    { kind: 'deleted', n: f.removed },
  ])
})
const pushedBy = computed(() => {
  const c = incoming?.commits
  if (!c) return ''
  const who = incoming?.author ? `${incoming.author} pushed` : 'Pushed'
  return [`${who} ${c} commit${c === 1 ? '' : 's'}`, incoming?.when].filter(Boolean).join(' · ')
})
const afterCounts = computed(() =>
  after
    ? nonZero([
        { kind: 'changed since last view', n: after.updated },
        { kind: 'modified', n: after.modified ?? 0 },
        { kind: 'added', n: after.added },
        { kind: 'deleted', n: after.removed },
      ])
    : [],
)
const hasUpdated = computed(() => (after?.updated ?? 0) + (after?.added ?? 0) > 0)
</script>

<template>
  <div v-if="incoming" role="status" class="flex items-center gap-3 border-b bg-muted px-3 py-2 text-xs sm:px-4">
    <CircleAlert class="size-4 shrink-0 text-attention" aria-hidden="true" />
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 leading-5">
      <span class="font-semibold text-foreground">New changes</span>
      <template v-if="incoming.pending">
        <Skeleton class="h-5 w-20 rounded-md" />
        <Skeleton class="h-5 w-16 rounded-md" />
      </template>
      <template v-else>
        <span
          v-for="c in incomingCounts"
          :key="c.kind"
          :data-count="c.kind"
          :title="TITLE[c.kind]"
          class="inline-flex h-5 items-center gap-1 rounded-md border bg-background px-1.5 text-muted-foreground"
        >
          <span v-if="c.kind === 'changed since last view'" class="size-1.5 rounded-full bg-attention" aria-hidden="true" />
          <FileStatusIcon v-else :status="STATUS[c.kind]" decorative class="size-3" />
          <span class="font-semibold text-foreground tabular-nums">{{ c.n }}</span>{{ ' ' }}{{ c.kind }}
        </span>
        <span v-if="pushedBy" class="truncate text-muted-foreground">{{ pushedBy }}</span>
      </template>
    </div>
    <Button size="sm" variant="success" class="shrink-0 gap-2" :disabled="refreshing" aria-keyshortcuts="R" @click="emit('refresh')">
      <span class="relative flex size-2" aria-hidden="true"
        ><span
          class="absolute inline-flex size-full rounded-full bg-success-foreground opacity-70"
          :class="refreshing ? '' : 'motion-safe:animate-ping'" /><span
          class="relative inline-flex size-2 rounded-full bg-success-foreground"
      /></span>
      {{ refreshing ? 'Refreshing' : 'Refresh' }}
      <kbd class="rounded-[3px] border border-success-foreground/40 px-1 font-sans text-[10px] leading-4">R</kbd>
    </Button>
  </div>

  <div v-else-if="after" role="status" class="flex items-center gap-3 border-b bg-muted px-3 py-2 text-xs sm:px-4">
    <CircleCheck class="size-4 shrink-0 text-success" aria-hidden="true" />
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 leading-5">
      <span class="font-semibold text-foreground">Up to date</span>
      <span
        v-for="c in afterCounts"
        :key="c.kind"
        :data-count="c.kind"
        :title="TITLE[c.kind]"
        class="inline-flex h-5 items-center gap-1 rounded-md border bg-background px-1.5 text-muted-foreground"
      >
        <span v-if="c.kind === 'changed since last view'" class="size-1.5 rounded-full bg-attention" aria-hidden="true" />
        <FileStatusIcon v-else :status="STATUS[c.kind]" decorative class="size-3" />
        <span class="font-semibold text-foreground tabular-nums">{{ c.n }}</span>{{ ' ' }}{{ c.kind }}
      </span>
      <span v-if="!afterCounts.length" class="text-muted-foreground">Nothing changed in files you viewed</span>
    </div>
    <template v-if="hasUpdated">
      <Button size="sm" variant="outline" class="shrink-0" :aria-pressed="onlyUpdated" @click="emit('showOnly')">
        <ListFilter /> {{ onlyUpdated ? 'Show all files' : 'Show only these' }}
      </Button>
      <Button size="sm" variant="outline" class="shrink-0 gap-2" aria-keyshortcuts="U" @click="emit('next')">
        Next changed
        <kbd class="rounded-[3px] border px-1 font-sans text-[10px] leading-4 text-muted-foreground">U</kbd>
      </Button>
    </template>
    <Button variant="ghost" size="icon-sm" class="shrink-0" aria-label="Close" @click="emit('dismiss')"><X /></Button>
  </div>
</template>
