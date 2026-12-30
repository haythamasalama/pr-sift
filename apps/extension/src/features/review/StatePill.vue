<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import {
  Archive,
  CheckCheck,
  ChevronDown,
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
import { ROW } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Spinner } from '@/components/ui/spinner'
import { statusLink } from './statusLink'
import type { PrRef } from '../../lib/types'

/**
 * Where the pull request stands, in one pill: the state that matters most, and how many more hold with it. Pressed, it opens
 * every state in full with what settles it, and closing the pull request.
 */
const { pills, pr, canAct, canClose } = defineProps<{ pills: StatusPill[]; pr?: PrRef; canAct?: boolean; canClose?: boolean }>()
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
const BUTTONS: Record<Exclude<StatusAction, 'close'>, string> = {
  'see-comments': 'See comments',
  'resolve-conflicts': 'Resolve',
  'update-branch': 'Update branch',
  'view-checks': 'See checks',
  'ready-for-review': 'Ready for review',
  'delete-branch': 'Delete branch',
  reopen: 'Reopen',
  'disable-auto-merge': 'Turn off',
}
const PILL =
  'inline-flex h-[22px] shrink-0 items-center gap-[5px] rounded-[min(var(--radius),99px)] bg-[color-mix(in_srgb,var(--st)_9%,var(--background))] pr-[9px] pl-[7px] font-medium text-[color-mix(in_srgb,var(--st)_86%,var(--foreground))]'
const PRESSED =
  'pr-[7px] inset-ring inset-ring-[color-mix(in_srgb,var(--st)_24%,var(--background))] outline-none hover:bg-[color-mix(in_srgb,var(--st)_15%,var(--background))] focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=open]:bg-[color-mix(in_srgb,var(--st)_15%,var(--background))]'

const states = computed(() =>
  pills
    .filter((pill) => pill.kind !== 'checking')
    .map((pill) => ({
      ...pill,
      icon: ICONS[pill.kind as Exclude<StatusKind, 'checking'>],
      link: pr ? statusLink(pill.action, pr) : null,
      word: pill.action && pill.action !== 'close' ? BUTTONS[pill.action] : '',
    })),
)
const settles = (state: { link: unknown; word: string }) => !!state.link || (canAct && !!state.word)
const lead = computed(() => states.value[0])
const more = computed(() => states.value.length - 1)
const opens = computed(() => canClose || states.value.length > 1 || states.value.some(settles))
const hints = computed(() => states.value.map((state) => state.hint).join(' '))

const open = shallowRef(false)
const busy = shallowRef<StatusAction | null>(null)
function run(action: StatusAction) {
  if (busy.value) return
  busy.value = action
  emit('act', action, () => {
    busy.value = null
    open.value = false
  })
}
</script>

<template>
  <Popover v-if="lead && opens" v-model:open="open">
    <PopoverTrigger as-child>
      <button
        type="button"
        :class="[PILL, PRESSED, TONES[lead.tone]]"
        :data-state-pill="lead.kind"
        :title="hints"
        :aria-label="`${states.map((state) => state.label).join(', ')}. See what you can do`"
      >
        <component :is="lead.icon" class="size-3 shrink-0" aria-hidden="true" />{{ lead.label
        }}<span
          v-if="more"
          class="rounded-full bg-[color-mix(in_srgb,var(--st)_22%,var(--background))] px-[5px] text-[10px] leading-[15px] tabular-nums"
          >+{{ more }}</span
        ><ChevronDown class="size-3 shrink-0 opacity-70" aria-hidden="true" />
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" class="w-[340px] gap-0 divide-y p-0" aria-label="Where this pull request stands">
      <ul class="flex flex-col p-1.5">
        <li
          v-for="state in states"
          :key="state.kind"
          class="flex items-start gap-2 p-1.5"
          :class="TONES[state.tone]"
          :data-state-row="state.kind"
        >
          <component :is="state.icon" class="mt-[3px] size-3.5 shrink-0 text-(--st)" aria-hidden="true" />
          <div class="min-w-0 flex-1">
            <p class="text-[13px] leading-5 font-medium">{{ state.label }}</p>
            <p v-if="state.hint" class="text-xs break-words text-muted-foreground">{{ state.hint }}</p>
          </div>
          <Button v-if="state.link" as-child variant="outline" size="xs"
            ><a :href="state.link.href" target="_blank" rel="noopener noreferrer" :title="state.link.label" @click="open = false"
              >{{ state.word }}<ExternalLink aria-hidden="true" /></a
          ></Button>
          <Button v-else-if="settles(state)" variant="outline" size="xs" :disabled="!!busy" @click="run(state.action!)"
            ><Spinner v-if="busy === state.action" class="size-3" />{{ state.word }}</Button
          >
        </li>
      </ul>
      <div v-if="canClose" class="p-1.5">
        <button type="button" :class="[ROW, 'gap-2 px-1.5 text-[13px] text-destructive']" :disabled="!!busy" @click="run('close')">
          <GitPullRequestClosed class="size-3.5 shrink-0" aria-hidden="true" />Close pull request
        </button>
      </div>
    </PopoverContent>
  </Popover>
  <span v-else-if="lead" :class="[PILL, TONES[lead.tone]]" :data-state-pill="lead.kind" :title="hints">
    <component :is="lead.icon" class="size-3 shrink-0" aria-hidden="true" />{{ lead.label }}
  </span>
</template>
