<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { ChevronsDownUp, ChevronsUpDown, CircleAlert, GitPullRequest, KeyRound, RefreshCw, Timer, WifiOff } from '@lucide/vue'
import {
  NO_PULL_FILTERS,
  canApprovePull,
  canClosePull,
  canMergeNow,
  filterPulls,
  groupPulls,
  pickPullFilter,
  pullFilterCount,
  pullSections,
  showsPull,
  timeAgo,
  type MergeMethod,
  type PullItem,
  type PullShow,
  type ReviewEvent,
} from '@pr-sift/core'
import { ROW } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import NoticeBar from '../../components/NoticeBar.vue'
import SearchField from '../../components/SearchField.vue'
import { openOptions } from '../../lib/extension'
import { whenIdle } from '../../lib/idle'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting } from '../../lib/settings'
import type { PullListRef, Settings } from '../../lib/types'
import { usePane } from '../nav/pane'
import AutoOpenTip from '../review/AutoOpenTip.vue'
import LoadProblem from '../review/LoadProblem.vue'
import { watchToken } from '../review/github'
import { clock as clockOf } from '../review/problem'
import { prefetchPr } from '../review/pull'
import { useConnection } from '../review/useConnection'
import { pullListKey } from './context'
import { TOOL_ICON } from './controls'
import ActOnPullsDialog from './ActOnPullsDialog.vue'
import ClosePullDialog from './ClosePullDialog.vue'
import PullFilterBar from './PullFilterBar.vue'
import { TooltipProvider } from '@/components/ui/tooltip'
import PullFilterMenu from './PullFilterMenu.vue'
import PullGroupMenu from './PullGroupMenu.vue'
import PullListSkeleton from './PullListSkeleton.vue'
import PullSelectionBar from './PullSelectionBar.vue'
import PullTable, { type TableSection } from './PullTable.vue'
import PullViewMenu from './PullViewMenu.vue'
import SegmentedTabs from './SegmentedTabs.vue'
import { usePulls } from './usePulls'
import { usePullSelection } from './usePullSelection'
import { usePullView } from './usePullView'

const { list, active = true } = defineProps<{
  list: PullListRef
  /** False while another tab is on screen. */
  active?: boolean
}>()
const emit = defineEmits<{ open: [pull: PullItem]; total: [open: number]; order: [pulls: PullItem[]] }>()

const { page, pulls, at, loading, loadingMore, problem, outcomes, start, refresh, refreshIfStale, more, reviewed, labelled, finished } =
  usePulls(list)
const store = usePullView()
const { view } = store
const settings = shallowRef<Settings>(DEFAULTS)
const connected = shallowRef<boolean | null>(null)
const now = shallowRef(Date.now())
const me = computed(() => page.value?.me)

const text = shallowRef('')
const show = shallowRef<PullShow>('all')
const filters = shallowRef(NO_PULL_FILTERS)

const SHOWS: { value: PullShow; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'review', label: 'Needs review' },
  { value: 'mine', label: 'Mine' },
  { value: 'drafts', label: 'Drafts' },
]
// While nothing is known yet the column stays, so it doesn't jump in for the many repositories that have CI.
const ci = computed(() => pulls.value.some((pull) => pull.state?.checks) || pulls.value.every((pull) => !pull.state))
const shows = computed(() =>
  SHOWS.map((option) => ({ ...option, count: pulls.value.filter((pull) => showsPull(pull, option.value, me.value)).length })),
)
const visible = computed(() => filterPulls(pulls.value, { text: text.value, show: show.value, filters: filters.value, me: me.value }))
const { picked, selected, select, clear: unselect } = usePullSelection(visible, me, outcomes)
const usable = computed(() => ({
  approve: picked.value.filter((pull) => canApprovePull(pull, me.value)),
  merge: picked.value.filter(canMergeNow),
  close: picked.value.filter((pull) => canClosePull(pull, me.value)),
}))
// What was asked about stays as it was: the rows behind change as each one is done.
const asking = shallowRef<{ action: 'approve' | 'merge' | 'close'; pulls: PullItem[]; skipped: number } | null>(null)
const ask = (action: 'approve' | 'merge' | 'close') => {
  const chosen = usable.value[action]
  asking.value = { action, pulls: chosen, skipped: picked.value.length - chosen.length }
}
// Escape drops the selection first, and only then closes the list.
function onEscape(e: KeyboardEvent) {
  if (!picked.value.length) return
  e.stopPropagation()
  unselect()
}
const how = computed(() => view.value.grouping[list.scope])
const sections = computed<TableSection[]>(() =>
  pullSections(visible.value, list.scope).map(({ title, pulls: items }) => ({
    title,
    count: items.length,
    groups: groupPulls(items, how.value).map((group) => ({
      ...group,
      foldKey: `${list.scope}:${how.value}:${title}:${group.key}`,
    })),
  })),
)
// Previous and Next walk the list as it is shown.
const order = computed(() => sections.value.flatMap((section) => section.groups.flatMap((group) => group.items)))
watch(order, (pulls) => emit('order', pulls))
watch(
  () => page.value?.total,
  (total) => total !== undefined && emit('total', total),
)
const foldKeys = computed(() => (how.value === 'none' ? [] : sections.value.flatMap((s) => s.groups.map((g) => g.foldKey))))
const allFolded = computed(() => foldKeys.value.every((key) => view.value.folded.includes(key)))

function clear() {
  text.value = ''
  show.value = 'all'
  filters.value = NO_PULL_FILTERS
}
// Escape empties the search first, and only then closes the list.
function onSearchEscape(e: KeyboardEvent) {
  if (!text.value) return
  e.stopPropagation()
  text.value = ''
}
const narrowed = computed(() => !!text.value.trim() || show.value !== 'all' || pullFilterCount(filters.value) > 0)
// The tabs show what they narrow themselves.
const filtering = computed(() => !!text.value.trim() || pullFilterCount(filters.value) > 0)

// About a screen and a half of rows.
const FIRST_ROWS = 20
const limit = shallowRef(FIRST_ROWS)
let cancelGrow = () => {}
function grow() {
  cancelGrow()
  if (limit.value >= pulls.value.length) return
  cancelGrow = whenIdle(() => {
    limit.value += FIRST_ROWS
    grow()
  })
}
watch(() => pulls.value.length, grow)
// Clearing a search brings every row back; drawing them in turns keeps typing smooth.
watch([text, show, filters, how], () => {
  limit.value = FIRST_ROWS
  grow()
})

const REVIEWS: Record<ReviewEvent, Parameters<typeof reviewed>[1]> = {
  APPROVE: 'APPROVED',
  REQUEST_CHANGES: 'CHANGES_REQUESTED',
  COMMENT: 'COMMENTED',
}
const refOf = (pull: PullItem) => ({ owner: pull.owner, repo: pull.repo, number: pull.number })

provide(pullListKey, {
  me,
  now,
  ci,
  view,
  method: computed(() => settings.value.mergeMethod),
  outcomes,
  pickMethod: (method: MergeMethod) => {
    settings.value = { ...settings.value, mergeMethod: method }
    void saveSetting('mergeMethod', method)
  },
  open: (pull) => emit('open', pull),
  pick: (filter) => (filters.value = pickPullFilter(filters.value, filter)),
  selected,
  select,
  prefetch: (pull) => prefetchPr(refOf(pull)),
  reviewed: (pull, event) => reviewed(pull, REVIEWS[event]),
  labelled,
  finished,
})

const status = computed(() => (page.value ? 'ready' : problem.value ? 'error' : 'loading'))
// The rows stay on screen when a refresh fails, with how old they are.
const notice = computed(() => {
  if (!problem.value) return null
  const from = `This is the list from ${timeAgo(new Date(at.value).toISOString(), now.value)}.`
  switch (problem.value.kind) {
    case 'token':
      return { icon: KeyRound, tone: 'text-destructive', title: 'Your GitHub token stopped working.', text: from, token: true }
    case 'offline':
      return {
        icon: WifiOff,
        tone: 'text-attention',
        title: 'No internet connection.',
        text: `${from} It refreshes once you are back online.`,
      }
    case 'limit':
      return {
        icon: Timer,
        tone: 'text-attention',
        title: 'GitHub asked PR Sift to wait.',
        text: `${from} Try again at ${clockOf(problem.value.until ?? 0)}.`,
      }
    case 'timeout':
    case 'network':
      return { icon: CircleAlert, tone: 'text-attention', title: 'Could not reach GitHub.', text: from }
    case 'down':
      return { icon: CircleAlert, tone: 'text-attention', title: 'GitHub is having a problem.', text: from }
    default:
      return { icon: CircleAlert, tone: 'text-attention', title: 'Could not refresh the list.', text: `${problem.value.detail} ${from}` }
  }
})
useConnection({
  status,
  problem,
  load: refresh,
  lostConnection: () => undefined,
  onBack: () => void refresh(),
})

// With the tabs on the side, what picks the rows stands in their column, where the other pages have their files.
const pane = usePane()
const inColumn = computed(() => !!pane.host.value && !pane.hidden.value)
const showing = computed(() => (show.value === 'all' ? 'Pull requests' : SHOWS.find((option) => option.value === show.value)!.label))

const root = useTemplateRef<HTMLElement>('root')
const onReturn = () => {
  now.value = Date.now()
  if (!document.hidden && active && connected.value) refreshIfStale()
}
watch(
  () => active,
  (now) => {
    if (!now) return
    root.value?.focus({ preventScroll: true })
    // A review may have approved or merged one meanwhile.
    if (connected.value && page.value) void refresh()
  },
)
let clock = 0
let stopSettings = () => {}
let stopToken = () => {}

onMounted(async () => {
  root.value?.focus({ preventScroll: true })
  clock = window.setInterval(() => (now.value = Date.now()), 60_000)
  document.addEventListener('visibilitychange', onReturn)
  stopSettings = onSettingsChange((next) => (settings.value = next))
  // The look comes before the rows, or a grouped list would first flash ungrouped.
  const ready = store.load()
  stopToken = watchToken((present) => {
    const before = connected.value
    connected.value = present
    // A new token in place of the old one may be what the list was waiting for.
    if (present) void (before ? refresh() : ready.then(start))
  })
  settings.value = await getSettings()
})
onBeforeUnmount(() => {
  cancelGrow()
  window.clearInterval(clock)
  document.removeEventListener('visibilitychange', onReturn)
  stopSettings()
  stopToken()
})
watch(at, () => (now.value = Date.now()))
</script>

<template>
  <div ref="root" tabindex="-1" class="absolute inset-0 flex flex-col bg-background text-foreground outline-none" @keydown.esc="onEscape">
    <Teleport v-if="pane.host.value && connected !== false && status !== 'error'" :to="pane.host.value">
      <div v-show="active" class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        <SearchField v-model="text" label="Search pull requests" :disabled="!page" class="shrink-0" @keydown.esc="onSearchEscape" />
        <div v-if="page" role="group" aria-label="Show" class="flex flex-col gap-0.5">
          <button
            v-for="o in shows"
            :key="o.value"
            type="button"
            :class="[ROW, 'h-[34px] shrink-0 px-2.5', show === o.value ? 'bg-chosen font-medium hover:bg-chosen' : '']"
            :aria-pressed="show === o.value"
            @click="show = o.value"
          >
            <span class="flex-1">{{ o.label }}</span><span class="text-xs font-normal text-muted-foreground tabular-nums">{{
              o.count
            }}</span>
          </button>
        </div>
        <div v-else class="flex flex-col gap-5 px-2.5 pt-2">
          <Skeleton v-for="w in [40, 96, 52, 60]" :key="w" class="h-2.5" :style="{ width: `${w}px` }" />
        </div>
      </div>
    </Teleport>

    <h2 v-if="!inColumn" class="sr-only">Pull requests</h2>
    <div v-if="connected !== false && status !== 'error'" class="flex shrink-0 flex-col">
      <div
        class="flex min-h-[52px] flex-wrap items-center gap-x-3 gap-y-2 py-2 pr-[calc(0.75rem+var(--shell-end,0px))] pl-[calc(1rem+var(--shell-start,0px))]"
      >
        <h2 v-if="inColumn" class="pl-1 text-[15px] font-medium">{{ showing }}</h2>
        <template v-else>
          <SearchField
            v-model="text"
            label="Search pull requests"
            :disabled="!page"
            class="w-[280px] max-w-full"
            @keydown.esc="onSearchEscape"
          />
          <SegmentedTabs v-if="page" v-model="show" :options="shows" label="Show" />
          <Skeleton v-else class="h-9 w-80 max-w-full rounded-lg" />
        </template>
        <span class="ml-auto flex flex-wrap items-center gap-0.5">
          <template v-if="page">
            <Button
              variant="ghost"
              size="icon-xs"
              :class="TOOL_ICON"
              aria-label="Refresh"
              :title="`Refresh · updated ${timeAgo(new Date(at).toISOString(), now)}`"
              :disabled="loading"
              @click="refresh"
            >
              <RefreshCw :class="loading ? 'animate-spin' : ''" />
            </Button>
            <Button
              v-if="foldKeys.length"
              variant="ghost"
              size="icon-xs"
              :class="TOOL_ICON"
              :aria-label="allFolded ? 'Expand all' : 'Collapse all'"
              :title="allFolded ? 'Expand all' : 'Collapse all'"
              @click="store.fold(foldKeys, !allFolded)"
            >
              <ChevronsUpDown v-if="allFolded" /><ChevronsDownUp v-else />
            </Button>
            <PullFilterMenu v-model="filters" :pulls="pulls" :ci="ci" />
          </template>
          <PullGroupMenu :model-value="how" :scope="list.scope" @update:model-value="(v) => store.groupBy(list.scope, v)" />
          <PullViewMenu :store="store" :ci="ci" />
        </span>
      </div>

      <PullFilterBar
        v-if="page && filtering"
        v-model:filters="filters"
        v-model:text="text"
        :pulls="pulls"
        :shown="visible.length"
        @clear="clear"
      />
    </div>

    <AutoOpenTip v-if="connected && page" :enabled="settings.autoOpen" />
    <NoticeBar v-if="page && notice" :title="notice.title">
      <template #icon><component :is="notice.icon" :class="notice.tone" /></template>
      {{ notice.text }}
      <template #actions>
        <Button v-if="notice.token" size="sm" @click="openOptions('token')">Update token</Button>
        <Button v-else variant="outline" size="sm" @click="refresh">Try again</Button>
      </template>
    </NoticeBar>

    <main class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-5">
      <Empty v-if="connected === false" class="mx-auto mt-16 max-w-md flex-none border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon"><KeyRound /></EmptyMedia>
          <EmptyTitle class="text-sm">Connect GitHub to see the list</EmptyTitle>
          <EmptyDescription>It uses the same token as Approve and Merge in the review.</EmptyDescription>
        </EmptyHeader>
        <Button @click="openOptions('token')">Connect GitHub</Button>
      </Empty>
      <LoadProblem
        v-else-if="status === 'error' && problem"
        what="list"
        :problem="problem"
        v-bind="list.scope === 'repo' ? { owner: list.owner, repo: list.repo } : {}"
        :url="list.scope === 'repo' ? `https://github.com/${list.owner}/${list.repo}/pulls` : 'https://github.com/pulls'"
        @retry="refresh"
      />
      <div v-else class="flex flex-col gap-3">
        <PullListSkeleton v-if="!page" />
        <Empty v-else-if="!visible.length" class="mx-auto mt-12 max-w-md flex-none border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon"><GitPullRequest /></EmptyMedia>
            <EmptyTitle class="text-sm">{{ narrowed ? 'No pull requests match' : 'No open pull requests' }}</EmptyTitle>
          </EmptyHeader>
          <Button v-if="narrowed" variant="outline" size="sm" @click="clear">Clear filters</Button>
        </Empty>
        <TooltipProvider v-else :delay-duration="200">
          <PullTable :sections="sections" :scope="list.scope" :limit="limit" @fold="(key, on) => store.fold([key], on)" />
        </TooltipProvider>

        <PullSelectionBar
          v-if="picked.length"
          :pulls="picked"
          :approve="usable.approve.length"
          :merge="usable.merge.length"
          :close="usable.close.length"
          @approve="ask('approve')"
          @merge="ask('merge')"
          @close="ask('close')"
          @clear="unselect"
        />
        <ClosePullDialog
          v-if="asking?.action === 'close'"
          :pulls="asking.pulls"
          @closed="(pull) => finished(pull, { kind: 'closed' })"
          @cancel="asking = null"
          @done="asking = null"
        />
        <ActOnPullsDialog v-else-if="asking" v-bind="{ ...asking, action: asking.action }" @cancel="asking = null" @done="asking = null" />

        <div v-if="page && page.total > pulls.length" class="flex items-center justify-center gap-3 py-1 text-xs text-muted-foreground">
          <span class="tabular-nums">Showing the {{ pulls.length }} updated last, of {{ page.total }}</span>
          <Button v-if="page.next" variant="outline" size="sm" :disabled="loadingMore" @click="more">
            <RefreshCw v-if="loadingMore" class="animate-spin" />Show more
          </Button>
        </div>
      </div>
    </main>
  </div>
</template>
