<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  GitBranch,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  MessageSquare,
} from '@lucide/vue'
import type { PrStatus, StatusTone } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import type { PrInfo, PrRef } from '../../lib/types'
import LinkedIssues from './LinkedIssues.vue'
import CommitsMenu from './CommitsMenu.vue'
import type { CommitRange, PrCommit } from './commits'
import type { Conversation } from './conversation'
import { statusLink } from './statusLink'

const {
  info,
  conversation,
  pr,
  commitList = [],
  status = null,
} = defineProps<{
  info: PrInfo | null
  conversation: Conversation | null
  pr?: PrRef
  commitList?: PrCommit[]
  status?: PrStatus | null
}>()
const range = defineModel<CommitRange | null>('range', { default: null })
const panel = defineModel<'description' | 'conversation' | null>('panel', { default: null })
const toggle = (tab: 'description' | 'conversation') => (panel.value = panel.value === tab ? null : tab)

const STATES = {
  open: { label: 'Open', icon: GitPullRequest, tone: 'text-success-fg' },
  draft: { label: 'Draft', icon: GitPullRequestDraft, tone: 'font-medium text-attention' },
  merged: { label: 'Merged', icon: GitMerge, tone: 'text-merged' },
  closed: { label: 'Closed', icon: GitPullRequestClosed, tone: 'text-destructive' },
}

const TEXT: Record<StatusTone, string> = {
  danger: 'text-destructive',
  attention: 'text-attention',
  success: 'text-success-fg',
  muted: 'text-muted-foreground',
  merged: 'text-merged',
}
const DOT: Record<StatusTone, string> = {
  danger: 'bg-destructive',
  attention: 'bg-attention',
  success: 'bg-success-fg',
  muted: 'bg-muted-foreground',
  merged: 'bg-merged',
}

const copied = shallowRef('')
let copiedTimer = 0

async function copyBranch(branch: string) {
  await navigator.clipboard.writeText(branch)
  copied.value = branch
  clearTimeout(copiedTimer)
  copiedTimer = window.setTimeout(() => (copied.value = ''), 1500)
}

// What stands in the way already says that it is open.
const state = computed(() => (info?.state && !(info.state === 'open' && status?.chip) ? STATES[info.state] : null))
const link = computed(() => (pr ? statusLink(status?.bar, pr) : null))
const commits = computed(() =>
  info?.commits === undefined || commitList.length ? '' : `${info.commits} commit${info.commits === 1 ? '' : 's'}`,
)
const comments = computed(() => (conversation?.conversation ?? 0) + (conversation?.code ?? 0))
const commentsTitle = computed(() =>
  conversation
    ? `${comments.value} comments: ${conversation.conversation} in the conversation, ${conversation.code} on the code. Show them here.`
    : '',
)
</script>

<template>
  <!-- Who wrote it and the count of commits give way first, so the branch keeps a name that can be read. -->
  <div
    class="@container/meta flex min-w-0 items-center gap-3 overflow-hidden text-xs leading-[18px] whitespace-nowrap text-muted-foreground"
  >
    <span v-if="info?.author" class="hidden min-w-0 shrink-0 items-center gap-1.5 @min-[560px]/meta:flex">
      <Avatar class="size-4">
        <AvatarImage v-if="info.authorAvatar" :src="info.authorAvatar" alt="" />
        <AvatarFallback class="text-[8px] uppercase">{{ info.author.slice(0, 1) }}</AvatarFallback>
      </Avatar>
      {{ info.author }}
    </span>
    <span v-if="info?.base && info.head" class="hidden min-w-0 items-center gap-1.5 @min-[380px]/meta:flex">
      <GitBranch class="size-[13px] shrink-0 text-branch" />
      <template v-for="(branch, i) in [info.head, info.base]" :key="i">
        <ArrowRight v-if="i" class="size-3.5 shrink-0 text-foreground" aria-label="into" />
        <button
          type="button"
          class="inline-flex h-[18px] min-w-0 items-center gap-1 rounded-[min(var(--radius),5px)] border border-(--chip) bg-background px-1.5 font-mono text-[11px] font-medium hover:bg-accent"
          :class="i ? 'shrink-0 text-foreground' : 'text-branch'"
          :title="copied === branch ? 'Copied' : `${branch} · click to copy the name`"
          :aria-label="`Copy ${branch}`"
          @click="copyBranch(branch)"
        >
          <span class="truncate">{{ branch }}</span><Check v-if="copied === branch" class="size-3 shrink-0 text-success-fg" />
        </button>
      </template>
    </span>
    <span v-if="state" class="inline-flex shrink-0 items-center gap-1.5" :class="state.tone">
      <component :is="state.icon" class="size-[13px]" />{{ state.label }}
    </span>
    <Skeleton v-if="status?.chip?.kind === 'checking'" class="h-2.5 w-20 shrink-0" aria-label="Checking the merge status" />
    <a
      v-else-if="status?.chip && link"
      :href="link.href"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex shrink-0 items-center gap-1.5 no-underline underline-offset-2 hover:underline"
      :class="TEXT[status.chip.tone]"
      :title="[status.bar?.title, status.bar?.detail, link.label].filter(Boolean).join(' ')"
      ><span class="size-[7px] rounded-full" :class="DOT[status.chip.tone]" />{{ status.chip.label
      }}<ExternalLink class="size-3 shrink-0" aria-hidden="true"
    /></a>
    <span
      v-else-if="status?.chip"
      class="inline-flex shrink-0 items-center gap-1.5"
      :class="TEXT[status.chip.tone]"
      :title="status.mergeBlocked ? `Can’t merge: ${status.mergeBlocked}` : status.chip.label"
      ><span class="size-[7px] rounded-full" :class="DOT[status.chip.tone]" />{{ status.chip.label }}</span
    >
    <span v-if="commits" class="hidden shrink-0 @min-[640px]/meta:inline">{{ commits }}</span>
    <CommitsMenu v-if="commitList.length" v-model="range" :commits="commitList" />
    <LinkedIssues v-if="pr" :key="`${pr.owner}/${pr.repo}#${pr.number}`" :pr="pr" />
    <button
      v-if="conversation"
      type="button"
      class="inline-flex shrink-0 items-center gap-1.5 hover:text-foreground"
      :class="panel === 'conversation' ? 'text-foreground' : ''"
      :aria-expanded="panel === 'conversation'"
      :title="commentsTitle"
      :aria-label="commentsTitle"
      @click="toggle('conversation')"
    >
      <MessageSquare class="size-[13px]" /><CountBadge :count="comments" />
    </button>
    <button
      type="button"
      class="inline-flex shrink-0 items-center gap-1.5 hover:text-foreground"
      :class="panel === 'description' ? 'text-foreground' : ''"
      :aria-expanded="panel === 'description'"
      title="Show the pull request description"
      @click="toggle('description')"
    >
      <FileText class="size-[13px]" />Description
      <ChevronDown class="size-3 transition-transform" :class="panel === 'description' ? 'rotate-180' : ''" />
    </button>
  </div>
</template>
