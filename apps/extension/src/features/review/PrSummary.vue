<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ArrowRight, Check, ChevronDown, FileText, GitBranch, GitCommitHorizontal, MessageSquare } from '@lucide/vue'
import { statePill, type PrStatus, type StatusAction } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import type { PrInfo, PrRef } from '../../lib/types'
import LinkedIssues from './LinkedIssues.vue'
import CommitsMenu from './CommitsMenu.vue'
import StatePill from './StatePill.vue'
import { READ, READ_OPEN } from './readButton'
import type { CommitRange, PrCommit } from './commits'
import type { Conversation } from './conversation'

/** The line under the title: who, where it stands, from which branch into which, and what there is to read. */
const {
  info,
  conversation,
  pr,
  commitList = [],
  status = null,
  canAct = false,
  checking = false,
  reading = false,
} = defineProps<{
  info: PrInfo | null
  conversation: Conversation | null
  pr?: PrRef
  commitList?: PrCommit[]
  status?: PrStatus | null
  canAct?: boolean
  /** Its state is on its way from GitHub. */
  checking?: boolean
  /** Its comments are on their way from GitHub. */
  reading?: boolean
}>()
const range = defineModel<CommitRange | null>('range', { default: null })
const panel = defineModel<'description' | 'conversation' | null>('panel', { default: null })
const emit = defineEmits<{ act: [action: StatusAction, done: () => void] }>()
const toggle = (tab: 'description' | 'conversation') => (panel.value = panel.value === tab ? null : tab)

const CHECKING = { kind: 'checking', tone: 'muted', label: 'Checking', hint: '' } as const
// Merged, closed and draft are known at once. Open says too little to stand in for what GitHub is about to say.
const pills = computed(() => {
  if (status) return status.pills
  if (!info?.state) return []
  return [checking && info.state === 'open' ? CHECKING : statePill(info.state)]
})

const copied = shallowRef('')
let copiedTimer = 0

async function copyBranch(branch: string) {
  await navigator.clipboard.writeText(branch)
  copied.value = branch
  clearTimeout(copiedTimer)
  copiedTimer = window.setTimeout(() => (copied.value = ''), 1500)
}

function act(action: StatusAction, done: () => void) {
  if (action !== 'see-comments') return emit('act', action, done)
  panel.value = 'conversation'
  done()
}

const commits = computed(() =>
  info?.commits === undefined || commitList.length ? '' : `${info.commits} commit${info.commits === 1 ? '' : 's'}`,
)
const comments = computed(() => (conversation?.conversation ?? 0) + (conversation?.code ?? 0))
const commentsTitle = computed(() =>
  conversation
    ? `${comments.value} comments: ${conversation.conversation} in the conversation, ${conversation.code} on the code. Show them here.`
    : 'Show the comments here',
)
// Without a token the comments can't be read, and the panel they open in says what to do about it.
const hasComments = computed(() => !!conversation || reading || !canAct)
</script>

<template>
  <!-- When there is no room for everything, words go before icons, and a long branch name is cut before anything is lost. -->
  <div class="ps-quiet @container/meta">
    <div class="flex min-h-[22px] flex-wrap items-center gap-x-2 gap-y-1 text-[11px] whitespace-nowrap @min-[720px]/meta:flex-nowrap">
      <span v-if="info?.author" class="inline-flex shrink-0 items-center gap-[5px] text-muted-foreground" :title="info.author">
        <Avatar class="size-[15px]">
          <AvatarImage v-if="info.authorAvatar" :src="info.authorAvatar" alt="" />
          <AvatarFallback class="text-[8px] uppercase">{{ info.author.slice(0, 1) }}</AvatarFallback>
        </Avatar>
        <span class="@max-[930px]/meta:sr-only">{{ info.author }}</span>
      </span>

      <Skeleton
        v-if="pills.some((pill) => pill.kind === 'checking')"
        class="h-2.5 w-[92px] shrink-0 rounded-[min(var(--radius),5px)]"
        aria-label="Checking the merge status"
      />
      <StatePill
        :pills="pills"
        :pr="pr"
        :people="conversation?.reviews.people"
        :reading="reading && !conversation"
        :can-act="canAct"
        :can-close="canAct && status?.canClose"
        @act="act"
      />

      <span
        v-if="info?.base && info.head"
        class="inline-flex min-w-[150px] items-center gap-1.5 text-muted-foreground font-mono text-[10.5px] leading-[14px]"
      >
        <GitBranch class="size-3 shrink-0" aria-hidden="true" />
        <template v-for="(branch, i) in [info.head, info.base]" :key="i">
          <ArrowRight v-if="i" class="size-3 shrink-0" aria-label="into" />
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-[min(var(--radius),6px)] bg-[color-mix(in_srgb,var(--branch)_9%,var(--background))] px-1.5 py-0.5 font-medium text-branch underline-offset-[3px] hover:underline"
            :class="i ? 'max-w-[45%] shrink-0' : 'min-w-0'"
            :title="copied === branch ? 'Copied' : `${branch} · click to copy the name`"
            :aria-label="`Copy ${branch}`"
            @click="copyBranch(branch)"
          >
            <span class="truncate">{{ branch }}</span><Check v-if="copied === branch" class="size-3 shrink-0" />
          </button>
        </template>
      </span>

      <!-- Two of them can have a ground at once, so they never touch. -->
      <div class="flex shrink-0 items-center gap-1 @min-[720px]/meta:ml-1">
        <span v-if="commits" class="inline-flex items-center gap-[5px] px-[7px] text-muted-foreground">
          <GitCommitHorizontal class="size-3 shrink-0" />{{ commits }}
        </span>
        <CommitsMenu v-if="commitList.length" v-model="range" :commits="commitList" />
        <LinkedIssues v-if="pr" :key="`${pr.owner}/${pr.repo}#${pr.number}`" :pr="pr" />
        <button
          v-if="hasComments"
          type="button"
          :class="[READ, panel === 'conversation' ? READ_OPEN : '']"
          :aria-expanded="panel === 'conversation'"
          :title="commentsTitle"
          :aria-label="commentsTitle"
          @click="toggle('conversation')"
        >
          <MessageSquare /><span class="@max-[930px]/meta:sr-only">Comments</span>
          <CountBadge v-if="conversation" :count="comments" class="h-[15px]! min-w-4! px-[5px]! text-[10px]!" />
          <Skeleton v-else-if="reading" class="h-[15px] w-4 rounded-full" />
        </button>
        <button
          v-if="info?.descriptionHtml?.trim()"
          type="button"
          :class="[READ, panel === 'description' ? READ_OPEN : '']"
          :aria-expanded="panel === 'description'"
          title="Show the pull request description"
          @click="toggle('description')"
        >
          <FileText /><span class="@max-[930px]/meta:sr-only">Description</span>
          <ChevronDown class="transition-transform" :class="panel === 'description' ? 'rotate-180' : ''" />
        </button>
        <span
          v-else-if="info?.descriptionHtml !== undefined"
          class="inline-flex items-center gap-[5px] px-[7px] text-muted-foreground"
          title="No description"
        >
          <FileText class="size-3 shrink-0" /><span class="@max-[930px]/meta:sr-only">No description</span>
        </span>
      </div>
    </div>
  </div>
</template>
