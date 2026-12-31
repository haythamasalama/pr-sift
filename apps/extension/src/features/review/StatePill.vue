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
import { timeAgo, type Reviewer, type StatusAction, type StatusKind, type StatusPill, type StatusTone } from '@pr-sift/core'
import { ROW } from '@/components/controls'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { statusLink } from './statusLink'
import type { PrRef } from '../../lib/types'

/**
 * Where the pull request stands, in one pill: the state that matters most, and how many more hold with it. Pressed, it opens
 * every state in full with what settles it, who said so, and closing the pull request.
 */
const {
  pills,
  pr,
  people = [],
  canAct,
  canClose,
  reading,
} = defineProps<{
  pills: StatusPill[]
  pr?: PrRef
  /** Who approved it or asked for changes, the newest first. */
  people?: Reviewer[]
  /** They are on their way from GitHub. */
  reading?: boolean
  canAct?: boolean
  canClose?: boolean
}>()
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

// The state that is about the reviews names the people behind it. When none is, as once it is merged, the first one does.
const SAID: Partial<Record<StatusKind, Reviewer['verdict']>> = { approved: 'approved', 'changes-requested': 'changes_requested' }
const REVIEWED: StatusKind[] = ['approved', 'changes-requested', 'needs-approval', 'needs-your-review', 'ready']
const reviewed = computed(() => states.value.find((state) => REVIEWED.includes(state.kind)) ?? lead.value)
const reviewers = computed(() => {
  const said = reviewed.value && SAID[reviewed.value.kind]
  return people
    .map((person) => ({
      ...person,
      when: [
        person.verdict === said ? '' : person.verdict === 'approved' ? 'approved' : 'asked for changes',
        person.at ? timeAgo(person.at, Date.now(), 'narrow') : '',
      ]
        .filter(Boolean)
        .join(' '),
    }))
    .sort((a, b) => Number(b.verdict === said) - Number(a.verdict === said))
})
const waits = computed(() => !!reading && !!reviewed.value && !!SAID[reviewed.value.kind])
const named = (kind: StatusKind) => kind === reviewed.value?.kind && (waits.value || reviewers.value.length > 0)

const opens = computed(() => canClose || states.value.length > 1 || states.value.some(settles) || waits.value || reviewers.value.length > 0)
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
        <li v-for="state in states" :key="state.kind" class="p-1.5" :class="TONES[state.tone]" :data-state-row="state.kind">
          <div class="flex items-start gap-2">
            <component :is="state.icon" class="mt-[3px] size-3.5 shrink-0 text-(--st)" aria-hidden="true" />
            <div class="min-w-0 flex-1">
              <p class="text-[13px] leading-5 font-medium">{{ state.label }}</p>
              <p v-if="state.hint && !(named(state.kind) && SAID[state.kind])" class="text-xs break-words text-muted-foreground">
                {{ state.hint }}
              </p>
            </div>
            <Button v-if="state.link" as-child variant="outline" size="xs"
              ><a :href="state.link.href" target="_blank" rel="noopener noreferrer" :title="state.link.label" @click="open = false"
                >{{ state.word }}<ExternalLink aria-hidden="true" /></a
            ></Button>
            <Button v-else-if="settles(state)" variant="outline" size="xs" :disabled="!!busy" @click="run(state.action!)"
              ><Spinner v-if="busy === state.action" class="size-3" />{{ state.word }}</Button
            >
          </div>
          <div v-if="named(state.kind) && waits" class="mt-1 ml-[22px] flex h-[26px] items-center gap-2" aria-label="Who reviewed it">
            <Skeleton class="size-[18px] rounded-full" /><Skeleton class="h-2.5 w-24" />
          </div>
          <ul v-else-if="named(state.kind)" class="mt-1 -mr-1.5 ml-4 max-h-[182px] overflow-y-auto" aria-label="Who reviewed it">
            <li v-for="person in reviewers" :key="person.login">
              <component
                :is="person.url ? 'a' : 'div'"
                v-bind="person.url ? { href: person.url, target: '_blank', rel: 'noopener noreferrer' } : {}"
                class="flex h-[26px] items-center gap-2 rounded-md px-1.5 text-xs outline-none"
                :class="person.url ? 'hover:bg-accent focus-visible:bg-accent' : ''"
                data-reviewer
              >
                <Avatar class="size-[18px]">
                  <AvatarImage v-if="person.avatar" :src="person.avatar" alt="" />
                  <AvatarFallback class="text-[8px] uppercase">{{ person.login.slice(0, 1) }}</AvatarFallback>
                </Avatar>
                <span class="min-w-0 truncate font-medium">{{ person.login }}</span>
                <span v-if="person.when" class="ml-auto shrink-0 text-muted-foreground tabular-nums">{{ person.when }}</span>
              </component>
            </li>
          </ul>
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
