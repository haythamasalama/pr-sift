<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ChevronDown, Ellipsis, GitMerge, GitPullRequestClosed } from '@lucide/vue'
import {
  MERGE_ACTIONS,
  canClosePull,
  canMergeNow,
  isMine,
  type MergeMethod,
  type PullItem,
  type ReviewEvent,
  type ReviewVerdict,
} from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import ReviewPopover from '../review/ReviewPopover.vue'
import { usePullList } from './context'
import ClosePullDialog from './ClosePullDialog.vue'
import MergeCard from './MergeCard.vue'

// In a list each button shows only when you can use it, so rows stay calm. The review keeps both in place.
const { pull } = defineProps<{ pull: PullItem }>()
const { me, method, outcomes, pickMethod, reviewed, finished } = usePullList()

const METHODS: { value: MergeMethod; hint: string }[] = [
  { value: 'squash', hint: 'One commit on the base branch' },
  { value: 'merge', hint: 'Every commit, plus a merge commit' },
  { value: 'rebase', hint: 'Every commit, without a merge commit' },
]
const VERDICTS: Record<string, ReviewVerdict> = { APPROVED: 'approved', CHANGES_REQUESTED: 'changes_requested' }

const pr = computed(() => ({ owner: pull.owner, repo: pull.repo, number: pull.number }))
const outcome = computed(() => outcomes.value.get(pull.url))
const own = computed(() => isMine(pull, me.value))
// Asked again after an earlier review, it needs a new one.
const verdict = computed(() => (pull.waiting ? null : (VERDICTS[pull.myReview ?? ''] ?? null)))
const canMerge = computed(() => canMergeNow(pull))
const mergeIsPrimary = computed(() => own.value || verdict.value === 'approved')
const optionalChecksFail = computed(() => pull.state?.mergeState === 'UNSTABLE')
const mergeTitle = computed(
  () => MERGE_ACTIONS[method.value] + (optionalChecksFail.value ? ' · Some checks are failing or still running' : ''),
)

const merging = shallowRef(false)
const closing = shallowRef(false)

// Told once the dialog leaves: the row drops its buttons, and the dialog may still say the branch stayed.
let closed = false
const onClosed = () => {
  closed = true
}
function leaveClose() {
  closing.value = false
  if (closed) finished(pull, { kind: 'closed' })
}

function onMerged(sha: string) {
  merging.value = false
  finished(pull, { kind: 'merged', sha })
}
</script>

<template>
  <div class="flex shrink-0 items-center gap-2">
    <span v-if="outcome?.kind === 'merged'" role="status" class="flex items-center gap-1.5 text-xs text-merged">
      <GitMerge class="size-3.5" /> Merged as <span class="font-mono">{{ outcome.sha.slice(0, 7) }}</span>
    </span>
    <span v-else-if="outcome" role="status" class="flex items-center gap-1.5 text-xs text-destructive">
      <GitPullRequestClosed class="size-3.5" /> Closed
    </span>
    <template v-else>
      <ReviewPopover
        v-if="!own && !pull.draft"
        :pr="pr"
        :head-sha="pull.headSha"
        can-act
        :mine="verdict"
        @reviewed="(event: ReviewEvent) => reviewed(pull, event)"
      />

      <Skeleton v-if="own && !pull.draft && !pull.state" class="h-8 w-28" />
      <Popover v-else-if="canMerge" v-model:open="merging">
        <div class="flex shrink-0">
          <PopoverTrigger as-child>
            <Button
              :variant="mergeIsPrimary ? 'success' : 'secondary'"
              class="relative h-[34px] rounded-r-none border-r-0 px-3.5 text-[13px] @max-3xl:px-2"
              :title="mergeTitle"
              :aria-label="mergeTitle"
            >
              <span v-if="optionalChecksFail" class="absolute -top-1 -left-1 size-2 rounded-full bg-attention ring-2 ring-background" />
              <GitMerge /><span class="@max-3xl:hidden @5xl:hidden">Merge</span
              ><span class="hidden @5xl:inline">{{ MERGE_ACTIONS[method] }}</span>
            </Button>
          </PopoverTrigger>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button
                :variant="mergeIsPrimary ? 'success' : 'secondary'"
                size="icon"
                class="h-[34px] w-[30px] rounded-l-none border-l-0 [&_svg:not([class*=size-])]:size-3.5"
                :class="
                  mergeIsPrimary
                    ? 'shadow-[inset_1px_0_0_color-mix(in_oklab,var(--success-foreground)_30%,var(--success))]'
                    : 'shadow-[inset_1px_0_0_var(--input)]'
                "
                aria-label="Choose how to merge"
                title="Choose how to merge"
              >
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-60">
              <DropdownMenuLabel class="text-xs">Merge method</DropdownMenuLabel>
              <DropdownMenuRadioGroup :model-value="method" @update:model-value="(v) => pickMethod(v as MergeMethod)">
                <DropdownMenuRadioItem v-for="m in METHODS" :key="m.value" :value="m.value" class="items-start">
                  <span class="flex flex-col">
                    <span>{{ MERGE_ACTIONS[m.value] }}</span>
                    <span class="text-[11px] text-muted-foreground">{{ m.hint }}</span>
                  </span>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <PopoverContent align="end" class="w-96 gap-3 p-3">
          <MergeCard :pr="pr" :base="pull.base" @cancel="merging = false" @merged="onMerged" />
        </PopoverContent>
      </Popover>

      <DropdownMenu v-if="canClosePull(pull, me)">
        <DropdownMenuTrigger as-child>
          <Button size="icon-sm" variant="ghost" class="text-muted-foreground" :aria-label="`More for #${pull.number}`"
            ><Ellipsis
          /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-52">
          <DropdownMenuItem variant="destructive" @select="closing = true"><GitPullRequestClosed /> Close pull request</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span v-else class="size-7 shrink-0 @max-3xl:hidden" aria-hidden="true" />
      <ClosePullDialog v-if="closing" :pulls="[pull]" @closed="onClosed" @cancel="leaveClose" @done="leaveClose" />
    </template>
  </div>
</template>
