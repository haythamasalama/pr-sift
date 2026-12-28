<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ChevronDown, GitMerge } from '@lucide/vue'
import type { MergeMethod, PrStatus, ReviewEvent, ReviewVerdict, StatusTone } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { PrInfo, PrRef } from '../../lib/types'
import type { Conversation } from './conversation'
import MergeSheet from './MergeSheet.vue'
import ReviewPopover from './ReviewPopover.vue'
import { pageViewer } from './github'

const {
  pr,
  info,
  headSha,
  canAct,
  conversation,
  status = null,
} = defineProps<{
  pr: PrRef
  info: PrInfo | null
  headSha: string
  canAct: boolean
  conversation: Conversation | null
  status?: PrStatus | null
}>()
const method = defineModel<MergeMethod>('method', { required: true })
const emit = defineEmits<{ reviewed: [event: ReviewEvent]; merged: [sha: string] }>()

const METHODS: { value: MergeMethod; action: string; hint: string }[] = [
  { value: 'squash', action: 'Squash and merge', hint: 'One commit on the base branch' },
  { value: 'merge', action: 'Merge pull request', hint: 'Every commit, plus a merge commit' },
  { value: 'rebase', action: 'Rebase and merge', hint: 'Every commit, without a merge commit' },
]

const DOT: Record<StatusTone, string> = {
  danger: 'bg-destructive',
  attention: 'bg-attention',
  success: 'bg-success',
  muted: 'bg-muted-foreground',
  merged: 'bg-merged',
}

const sheetOpen = shallowRef(false)
const withoutAi = shallowRef(false)
const verdict = shallowRef<ReviewVerdict | null | undefined>(undefined)

const state = computed(() => info?.state)
const viewer = computed(() => conversation?.viewer ?? pageViewer())
const isAuthor = computed(() => !!viewer.value && !!info?.author && viewer.value.toLowerCase() === info.author.toLowerCase())
const mine = computed(() => (verdict.value === undefined ? (conversation?.reviews.mine ?? null) : verdict.value))
// Approve always stays in place so the bar keeps its shape, disabled with the reason when it can't apply.
const reviewBlocked = computed(() =>
  status?.readOnly
    ? 'This repository is archived'
    : state.value === 'merged'
      ? 'Already merged'
      : state.value === 'closed'
        ? "Closed pull requests can't be reviewed"
        : isAuthor.value
          ? "You can't approve your own pull request"
          : state.value === 'draft'
            ? "Drafts can't be approved"
            : '',
)
// GitHub lets the author comment on their own pull request, but not approve it or request changes.
const changesBlocked = computed(() => (isAuthor.value ? "You can't request changes on your own pull request" : ''))
const mergeIsPrimary = computed(() => isAuthor.value || mine.value === 'approved')
const current = computed(() => METHODS.find((m) => m.value === method.value) ?? METHODS[0]!)
// The dot repeats the header's merge status on the button, for when the header is narrow.
const dot = computed(() => (status?.chip && status.chip.kind !== 'ready' && status.chip.kind !== 'checking' ? DOT[status.chip.tone] : ''))
const mergeBlocked = computed(() => {
  if (state.value === 'merged') return 'Already merged'
  if (state.value === 'closed') return 'Closed'
  if (!canAct) return 'Add a GitHub token in settings'
  // When you may bypass the branch rules, the merge sheet offers that instead, like GitHub's own box.
  if (conversation?.readiness === 'blocked' && conversation.canBypass) return ''
  if (status?.mergeBlocked) return status.mergeBlocked
  if (status?.chip?.kind === 'checking') return 'GitHub is still checking it'
  return ''
})
const mergeLabel = computed(() => (state.value === 'merged' ? 'Merged' : current.value.action))
const mergeTitle = computed(() => {
  if (mergeBlocked.value) return `Can’t merge: ${mergeBlocked.value}`
  const note = conversation?.readiness === 'blocked' && conversation.canBypass ? 'You can bypass the rules' : status?.chip?.label
  return [current.value.action, note].filter(Boolean).join(' · ')
})

function openSheet(leaveOutAi = false) {
  withoutAi.value = leaveOutAi
  sheetOpen.value = true
}

/** Opens the merge window as the button does. Gives the reason instead when the button is off. */
function openMerge(leaveOutAi: boolean): string {
  if (!mergeBlocked.value) openSheet(leaveOutAi)
  return mergeBlocked.value
}
defineExpose({ openMerge })

function onReviewed(event: ReviewEvent) {
  if (event === 'APPROVE') verdict.value = 'approved'
  else if (event === 'REQUEST_CHANGES') verdict.value = 'changes_requested'
  emit('reviewed', event)
}
</script>

<template>
  <ReviewPopover
    :pr="pr"
    :head-sha="headSha"
    :can-act="canAct"
    :mine="mine"
    :blocked="reviewBlocked"
    :changes-blocked="changesBlocked"
    @reviewed="onReviewed"
  />
  <div
    class="flex shrink-0"
    :class="mergeBlocked ? 'cursor-not-allowed' : ''"
    :title="mergeBlocked ? mergeTitle : undefined"
    :tabindex="mergeBlocked ? 0 : undefined"
  >
    <Button
      :variant="mergeIsPrimary ? 'success' : 'outline'"
      :disabled="!!mergeBlocked"
      class="relative rounded-r-none px-3 text-[13px]"
      :class="mergeIsPrimary ? 'border-r-0' : ''"
      :title="mergeTitle"
      :aria-label="mergeBlocked ? `${mergeLabel}, not possible: ${mergeBlocked}` : mergeTitle"
      @click="openSheet()"
    >
      <span v-if="dot" class="absolute -top-1 -left-1 size-2 rounded-full ring-2 ring-sidebar" :class="dot" />
      <GitMerge />
      <span class="hidden @[40rem]:inline @5xl:hidden">Merge</span><span class="hidden @5xl:inline">{{ mergeLabel }}</span>
    </Button>
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button
          :variant="mergeIsPrimary ? 'success' : 'outline'"
          :disabled="!!mergeBlocked"
          size="icon"
          class="w-7 rounded-l-none [&_svg:not([class*=size-])]:size-3.5"
          :class="
            mergeIsPrimary
              ? 'border-l-0 shadow-[inset_1px_0_0_color-mix(in_oklab,var(--success-foreground)_30%,var(--success))]'
              : 'border-l-0'
          "
          aria-label="Choose how to merge"
        >
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-60">
        <DropdownMenuLabel class="text-xs">Merge method</DropdownMenuLabel>
        <DropdownMenuRadioGroup :model-value="method" @update:model-value="(v) => (method = v as MergeMethod)">
          <DropdownMenuRadioItem v-for="m in METHODS" :key="m.value" :value="m.value" class="items-start">
            <span class="flex flex-col">
              <span>{{ m.action }}</span>
              <span class="text-[11px] text-muted-foreground">{{ m.hint }}</span>
            </span>
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
  <MergeSheet
    v-if="sheetOpen"
    :pr="pr"
    :info="info"
    :can-act="canAct"
    :method="withoutAi ? 'squash' : method"
    :without-ai="withoutAi"
    @close="sheetOpen = false"
    @merged="
      (sha) => {
        sheetOpen = false
        emit('merged', sha)
      }
    "
  />
</template>
