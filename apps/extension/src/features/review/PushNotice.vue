<script setup lang="ts">
import { computed } from 'vue'
import { CircleCheck, ListFilter, RefreshCw, X } from '@lucide/vue'
import CountBadge from '@/components/CountBadge.vue'
import { Button } from '@/components/ui/button'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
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

const plain = (c?: number) => (c ? `${c} new commit${c === 1 ? '' : 's'}` : 'New changes')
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
const counts = computed(() => (incoming ? incomingCounts.value : afterCounts.value))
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
  <!-- One button beside Approve, so a push never moves the code you are reading. What changed shows on hover. -->
  <div v-if="incoming || after" role="status" class="flex shrink-0 items-center gap-0.5">
    <HoverCard :open-delay="150" :close-delay="120">
      <HoverCardTrigger as-child>
        <Button
          v-if="incoming"
          variant="outline"
          class="gap-2 border-attention/55 px-2.5 text-[13px] hover:border-attention"
          :disabled="refreshing"
          aria-keyshortcuts="R"
          @click="emit('refresh')"
        >
          <RefreshCw class="text-attention" :class="refreshing ? 'animate-spin' : ''" />
          {{ refreshing ? 'Refreshing' : 'Refresh' }}
          <Skeleton v-if="incoming.pending" class="h-2.5 w-20 @max-[900px]:hidden" />
          <span v-else class="font-normal text-muted-foreground @max-[900px]:hidden">{{ plain(incoming.commits) }}</span>
          <kbd class="rounded-[min(var(--radius),4px)] border border-attention/45 px-1 font-sans text-[10px] leading-4 font-normal">R</kbd>
        </Button>
        <Button v-else-if="hasUpdated" variant="outline" class="gap-2 px-2.5 text-[13px]" aria-keyshortcuts="U" @click="emit('next')">
          <CircleCheck class="text-success-fg" /> Next changed
          <kbd class="rounded-[min(var(--radius),4px)] border px-1 font-sans text-[10px] leading-4 font-normal text-muted-foreground"
            >U</kbd
          >
        </Button>
        <span v-else class="flex h-8 items-center gap-1.5 px-1.5 text-[13px]"
          ><CircleCheck class="size-4 text-success-fg" /> Up to date</span
        >
      </HoverCardTrigger>
      <HoverCardContent align="end" class="flex w-72 flex-col gap-1 p-2 text-xs">
        <p class="px-2 pt-1 text-[13px] font-medium">{{ incoming ? 'New changes' : 'Up to date' }}</p>
        <p v-if="incoming && pushedBy" class="px-2 pb-1 text-muted-foreground">{{ pushedBy }}</p>
        <p v-for="c in counts" :key="c.kind" :data-kind="c.kind" :title="TITLE[c.kind]" class="flex h-7 items-center gap-2 px-2">
          <span v-if="c.kind === 'changed since last view'" class="mx-1 size-1.5 rounded-full bg-attention" aria-hidden="true" />
          <FileStatusIcon v-else :status="STATUS[c.kind]" decorative class="size-3.5" />
          <span class="flex-1 first-letter:uppercase">{{ c.kind }}</span>
          <CountBadge :count="c.n" />
        </p>
        <Button
          v-if="!incoming && hasUpdated"
          size="sm"
          variant="outline"
          class="m-1"
          :aria-pressed="onlyUpdated"
          @click="emit('showOnly')"
        >
          <ListFilter /> {{ onlyUpdated ? 'Show all files' : 'Show only these' }}
        </Button>
      </HoverCardContent>
    </HoverCard>
    <Button
      v-if="!incoming"
      variant="ghost"
      size="icon-sm"
      class="text-muted-foreground"
      aria-label="Close"
      title="Close"
      @click="emit('dismiss')"
      ><X
    /></Button>
  </div>
</template>
