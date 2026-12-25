<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  FileText,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  MessageSquare,
} from '@lucide/vue'
import type { PrStatus, StatusTone } from '@pr-sift/core'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import type { PrInfo, PrRef } from '../../lib/types'
import LinkedIssues from './LinkedIssues.vue'
import CommitsMenu from './CommitsMenu.vue'
import type { CommitRange, PrCommit } from './commits'
import type { Conversation } from './conversation'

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
  draft: { label: 'Draft', icon: GitPullRequestDraft, tone: 'text-muted-foreground' },
  merged: { label: 'Merged', icon: GitMerge, tone: 'text-merged' },
  closed: { label: 'Closed', icon: GitPullRequestClosed, tone: 'text-destructive' },
}

const CHIP: Record<StatusTone, string> = {
  danger: 'bg-destructive/10 text-destructive',
  attention: 'bg-attention/15 text-attention',
  success: 'bg-success/10 text-success-fg',
  muted: 'bg-muted text-muted-foreground',
  merged: 'bg-merged/10 text-merged',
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

const state = computed(() => (info?.state ? STATES[info.state] : null))
const verb = computed(() => (info?.state === 'merged' ? 'merged' : 'wants to merge'))
const commits = computed(() =>
  info?.commits === undefined || commitList.length ? '' : `${info.commits} commit${info.commits === 1 ? '' : 's'} `,
)
const comments = computed(() => (conversation?.conversation ?? 0) + (conversation?.code ?? 0))
const commentsTitle = computed(() =>
  conversation
    ? `${comments.value} comments: ${conversation.conversation} in the conversation, ${conversation.code} on the code. Show them here.`
    : '',
)
</script>

<template>
  <div class="flex min-w-0 items-center gap-2 overflow-hidden text-[11px] leading-4 text-muted-foreground">
    <span v-if="state" class="inline-flex shrink-0 items-center gap-1 font-medium" :class="state.tone">
      <component :is="state.icon" class="size-3" />{{ state.label }}
    </span>
    <Skeleton v-if="status?.chip?.kind === 'checking'" class="h-4 w-20 shrink-0 rounded-full" aria-label="Checking the merge status" />
    <span
      v-else-if="status?.chip"
      class="inline-flex h-4 shrink-0 items-center gap-1 rounded-full px-1.5 text-[10px] font-medium"
      :class="CHIP[status.chip.tone]"
      :title="status.mergeBlocked ? `Can’t merge: ${status.mergeBlocked}` : status.chip.label"
      ><span class="size-1.5 rounded-full" :class="DOT[status.chip.tone]" />{{ status.chip.label }}</span
    >
    <span v-if="info?.author && info.base && info.head" class="hidden min-w-0 items-center gap-1 truncate @3xl:flex">
      <Avatar class="size-4">
        <AvatarImage v-if="info.authorAvatar" :src="info.authorAvatar" alt="" />
        <AvatarFallback class="text-[8px] uppercase">{{ info.author.slice(0, 1) }}</AvatarFallback>
      </Avatar>
      <span class="truncate">
        <span class="font-medium text-foreground">{{ info.author }}</span>{{ ' ' }}
        <span class="hidden @[96rem]:inline">{{ `${verb} ${commits}into ` }}</span>
        <template v-for="(branch, i) in [info.base, info.head]" :key="i">
          <button
            type="button"
            class="inline-flex items-center gap-0.5 rounded-sm bg-emphasis/10 px-1 font-mono text-emphasis hover:bg-emphasis/20"
            :title="copied === branch ? 'Copied' : 'Copy the branch name'"
            :aria-label="`Copy ${branch}`"
            @click="copyBranch(branch)"
          >
            {{ branch }}<Check v-if="copied === branch" class="size-3" />
          </button>
          <template v-if="i === 0">
            <span class="hidden @[96rem]:inline">{{ ' from ' }}</span>
            <ArrowLeft class="mx-0.5 inline size-3 align-[-2px] @[96rem]:hidden" aria-label="from" />
          </template>
        </template>
      </span>
    </span>
    <CommitsMenu v-if="commitList.length" v-model="range" :commits="commitList" />
    <LinkedIssues v-if="pr" :key="`${pr.owner}/${pr.repo}#${pr.number}`" :pr="pr" />
    <button
      v-if="conversation"
      type="button"
      class="inline-flex shrink-0 items-center gap-1 hover:text-foreground"
      :class="panel === 'conversation' ? 'text-foreground' : ''"
      :aria-expanded="panel === 'conversation'"
      :title="commentsTitle"
      :aria-label="commentsTitle"
      @click="toggle('conversation')"
    >
      <MessageSquare class="size-3" />{{ comments }}
    </button>
    <button
      type="button"
      class="inline-flex shrink-0 items-center gap-1 hover:text-foreground"
      :class="panel === 'description' ? 'text-foreground' : ''"
      :aria-expanded="panel === 'description'"
      title="Show the pull request description"
      @click="toggle('description')"
    >
      <FileText class="size-3" />Description
      <ChevronDown class="size-3 transition-transform" :class="panel === 'description' ? 'rotate-180' : ''" />
    </button>
  </div>
</template>
