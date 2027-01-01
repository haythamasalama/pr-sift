<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { ChevronDown, GitMerge } from '@lucide/vue'
import type { MergeMethod, PrStatus, ReviewEvent, ReviewVerdict } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import type { PrInfo, PrRef } from '../../lib/types'
import type { Conversation } from './conversation'
import MergeForm from './MergeForm.vue'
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

const mergeOpen = shallowRef(false)
const merging = shallowRef(false)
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
// Green asks to be clicked, so a merge that can’t happen yet stays grey.
const mergeIsPrimary = computed(() => !mergeBlocked.value && (isAuthor.value || mine.value === 'approved'))
const current = computed(() => METHODS.find((m) => m.value === method.value) ?? METHODS[0]!)
const mergeBlocked = computed(() => {
  if (state.value === 'merged') return 'Already merged'
  if (state.value === 'closed') return 'Closed'
  if (!canAct) return 'Add a GitHub token in settings'
  if (status?.mergeBlocked) return status.mergeBlocked
  if (status?.pills.some((pill) => pill.kind === 'checking')) return 'GitHub is still checking it'
  return ''
})
const mergeLabel = computed(() => (state.value === 'merged' ? 'Merged' : current.value.action))
const mergeTitle = computed(() =>
  mergeBlocked.value
    ? `Can’t merge\n${mergeBlocked.value}`
    : [current.value.action, ...(status?.pills.map((pill) => pill.label) ?? [])].join(' · '),
)

function showMerge(leaveOutAi = false) {
  withoutAi.value = leaveOutAi
  mergeOpen.value = true
}

// The button also closes it, so a press on it is not a press outside. A merge on its way keeps it open for its answer.
const mergeBox = useTemplateRef<HTMLElement>('mergeBox')
function onOutside(event: Event) {
  // In the shadow root the event's own target is the host by now. Its path still starts where the press was.
  const path = (event as CustomEvent<{ originalEvent: Event }>).detail.originalEvent.composedPath()
  if (merging.value || path.includes(mergeBox.value!)) event.preventDefault()
}

/** Opens the merge window as the button does. Gives the reason instead when the button is off. */
function openMerge(leaveOutAi: boolean): string {
  if (!mergeBlocked.value) showMerge(leaveOutAi)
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
  <Popover :open="mergeOpen" @update:open="(open) => (mergeOpen = open || merging)">
    <PopoverAnchor as-child>
      <div
        ref="mergeBox"
        class="flex shrink-0"
        :class="mergeBlocked ? 'cursor-not-allowed' : ''"
        :title="mergeBlocked ? mergeTitle : undefined"
        :tabindex="mergeBlocked ? 0 : undefined"
      >
        <Button
          :variant="mergeIsPrimary ? 'success' : 'secondary'"
          :disabled="!!mergeBlocked"
          class="relative h-[34px] rounded-r-none border-r-0 px-3.5 text-[13px]"
          :title="mergeTitle"
          :aria-label="mergeBlocked ? `${mergeLabel}, not possible: ${mergeBlocked}` : mergeTitle"
          :aria-expanded="mergeOpen"
          @click="mergeOpen ? (mergeOpen = merging) : showMerge()"
        >
          <GitMerge />
          <span class="hidden @min-[400px]:inline @min-[740px]:hidden">Merge</span
          ><span class="hidden @min-[740px]:inline">{{ mergeLabel }}</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              :variant="mergeIsPrimary ? 'success' : 'secondary'"
              :disabled="!!mergeBlocked"
              size="icon"
              class="h-[34px] w-[30px] rounded-l-none border-l-0 [&_svg:not([class*=size-])]:size-3.5"
              :class="
                mergeIsPrimary
                  ? 'shadow-[inset_1px_0_0_color-mix(in_oklab,var(--success-foreground)_30%,var(--success))]'
                  : 'shadow-[inset_1px_0_0_var(--input)]'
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
    </PopoverAnchor>
    <PopoverContent align="end" class="w-[380px] gap-3 p-3" aria-label="Merge" @interact-outside="onOutside">
      <MergeForm
        v-model:busy="merging"
        :pr="pr"
        :info="info"
        :can-act="canAct"
        :method="withoutAi ? 'squash' : method"
        :without-ai="withoutAi"
        @close="mergeOpen = false"
        @merged="
          (sha) => {
            mergeOpen = false
            emit('merged', sha)
          }
        "
      />
    </PopoverContent>
  </Popover>
</template>
