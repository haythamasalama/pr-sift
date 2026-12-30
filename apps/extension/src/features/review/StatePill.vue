<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import {
  Archive,
  CheckCheck,
  CircleCheck,
  CircleX,
  ExternalLink,
  GitBranch,
  GitMerge,
  GitMergeConflict,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  Hourglass,
  ListOrdered,
  LoaderCircle,
  MessageSquareX,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from '@lucide/vue'
import type { StatusAction, StatusKind, StatusPill, StatusTone } from '@pr-sift/core'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { statusLink } from './statusLink'
import type { PrRef } from '../../lib/types'

/** One state of the pull request: a soft pill in its colour, and beside it, in plain words, the button that settles it. */
const { pill, pr, canAct } = defineProps<{ pill: StatusPill; pr?: PrRef; canAct?: boolean }>()
const emit = defineEmits<{ act: [action: StatusAction, done: () => void] }>()

const ICONS: Record<Exclude<StatusKind, 'checking'>, LucideIcon> = {
  'needs-your-review': UserCheck,
  'needs-review': Hourglass,
  'needs-approval': ShieldCheck,
  'changes-requested': MessageSquareX,
  approved: CheckCheck,
  ready: CircleCheck,
  'checks-running': LoaderCircle,
  'checks-failing': CircleX,
  conflicts: GitMergeConflict,
  behind: GitBranch,
  blocked: ShieldAlert,
  'auto-merge': GitMerge,
  queued: ListOrdered,
  draft: GitPullRequestDraft,
  open: GitPullRequest,
  merged: GitMerge,
  closed: GitPullRequestClosed,
  archived: Archive,
}
const TONES: Record<StatusTone, string> = {
  danger: '[--st:var(--destructive)]',
  attention: '[--st:var(--attention)]',
  success: '[--st:var(--success-fg)]',
  muted: '[--st:var(--muted-foreground)]',
  merged: '[--st:var(--merged)]',
}
const BUTTONS: Record<StatusAction, string> = {
  'see-comments': 'See comments',
  'resolve-conflicts': 'Resolve',
  'update-branch': 'Update branch',
  'view-checks': 'See why',
  'ready-for-review': 'Ready for review',
  'delete-branch': 'Delete branch',
  reopen: 'Reopen',
  'disable-auto-merge': 'Turn off',
}
const ACT =
  'inline-flex h-full items-center gap-[5px] rounded-[min(var(--radius),6px)] px-[7px] font-medium text-muted-foreground no-underline hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-60'

const icon = computed(() => (pill.kind === 'checking' ? null : ICONS[pill.kind]))
const link = computed(() => (pr ? statusLink(pill.action, pr) : null))
const button = computed(() => (pill.action && canAct ? BUTTONS[pill.action] : ''))

const busy = shallowRef(false)
function run() {
  if (!pill.action || busy.value) return
  busy.value = true
  emit('act', pill.action, () => (busy.value = false))
}
</script>

<template>
  <Skeleton v-if="!icon" class="h-2.5 w-[92px] shrink-0 rounded-[5px]" aria-label="Checking the merge status" />
  <span v-else class="inline-flex h-[22px] shrink-0 items-center gap-0.5" :class="TONES[pill.tone]" :data-state-pill="pill.kind">
    <span
      class="inline-flex h-full items-center gap-[5px] rounded-[min(var(--radius),99px)] bg-[color-mix(in_srgb,var(--st)_9%,var(--background))] pr-[9px] pl-[7px] font-medium text-[color-mix(in_srgb,var(--st)_86%,var(--foreground))]"
      :title="pill.hint"
    >
      <component :is="icon" class="size-3 shrink-0" aria-hidden="true" />{{ pill.label }}
    </span>
    <a v-if="link" :href="link.href" target="_blank" rel="noopener noreferrer" :class="ACT" :title="link.label"
      >{{ BUTTONS[pill.action!] }}<ExternalLink class="size-3 shrink-0" aria-hidden="true"
    /></a>
    <button v-else-if="button" type="button" :class="ACT" :disabled="busy" @click="run">
      <Spinner v-if="busy" class="size-3" />{{ button }}
    </button>
  </span>
</template>
