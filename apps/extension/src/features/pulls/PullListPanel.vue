<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ChevronsDownUp,
  ChevronsUpDown,
  CircleAlert,
  GitPullRequest,
  KeyRound,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Timer,
  WifiOff,
  X,
} from '@lucide/vue'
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
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import BrandMark from '../../components/BrandMark.vue'
import NoticeBar from '../../components/NoticeBar.vue'
import { coverPage } from '../../lib/coverPage'
import { openOptions } from '../../lib/extension'
import { whenIdle } from '../../lib/idle'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting } from '../../lib/settings'
import { prKey, type PullListRef, type Settings } from '../../lib/types'
import AutoOpenTip from '../review/AutoOpenTip.vue'
import LoadProblem from '../review/LoadProblem.vue'
import ReviewPanel from '../review/ReviewPanel.vue'
import { watchToken } from '../review/github'
import { clock as clockOf } from '../review/problem'
import { prefetchPr } from '../review/pull'
import { useConnection } from '../review/useConnection'
import SettingsSheet from '../settings/SettingsSheet.vue'
import type { SettingsSectionId } from '../settings/sections'
import { settingsOpenerKey } from '../settings/useSettingsOpener'
import { pullListKey } from './context'
import OwnerIcon from './OwnerIcon.vue'
import DensityToggle from './DensityToggle.vue'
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

const { list } = defineProps<{ list: PullListRef }>()
const emit = defineEmits<{ close: [] }>()
/** The pull request open on top of the list. */
const reviewing = defineModel<PullItem | null>('reviewing', { default: null })

const { page, pulls, at, loading, loadingMore, problem, outcomes, start, refresh, refreshIfStale, more, reviewed, finished } =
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
  open: (pull) => (reviewing.value = pull),
  pick: (filter) => (filters.value = pickPullFilter(filters.value, filter)),
  selected,
  select,
  prefetch: (pull) => prefetchPr(refOf(pull)),
  reviewed: (pull, event) => reviewed(pull, REVIEWS[event]),
  finished,
})

const position = computed(() => (reviewing.value ? order.value.findIndex((pull) => pull.url === reviewing.value!.url) : -1))
const step = (by: number) => {
  const next = order.value[position.value + by]
  if (position.value >= 0 && next) reviewing.value = next
}
// The review may have approved or merged it.
watch(reviewing, (pull) => {
  if (!pull) void refresh()
})

const settingsOpen = shallowRef(false)
const settingsSection = shallowRef<SettingsSectionId>()
provide(settingsOpenerKey, (section) => {
  // The token is typed on PR Sift's own page, never inside GitHub's.
  if (section === 'token') return openOptions('token')
  settingsSection.value = section
  settingsOpen.value = true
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

const root = useTemplateRef<HTMLElement>('root')
const onReturn = () => {
  now.value = Date.now()
  if (!document.hidden && !reviewing.value && connected.value) refreshIfStale()
}
let clock = 0
let uncover = () => {}
let stopSettings = () => {}
let stopToken = () => {}

onMounted(async () => {
  uncover = coverPage()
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
  uncover()
  cancelGrow()
  window.clearInterval(clock)
  document.removeEventListener('visibilitychange', onReturn)
  stopSettings()
  stopToken()
})
watch(at, () => (now.value = Date.now()))
</script>

<template>
  <div
    ref="root"
    tabindex="-1"
    class="fixed inset-0 z-40 flex flex-col bg-background text-foreground outline-none"
    :class="reviewing ? 'invisible' : ''"
    :inert="!!reviewing"
    @keydown.esc="onEscape"
  >
    <header class="flex min-h-14 shrink-0 items-center gap-3 border-b bg-sidebar px-4 py-2">
      <OwnerIcon v-if="list.scope === 'repo'" :owner="list.owner" class="size-9 rounded-md" />
      <span v-else class="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <BrandMark class="size-5" />
      </span>
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 class="truncate text-base leading-5 font-semibold">
          <template v-if="list.scope === 'repo'"
            ><span class="font-normal text-muted-foreground">{{ list.owner }}/</span>{{ list.repo }}</template
          >
          <template v-else>All repositories</template>
        </h1>
        <p class="flex h-4 items-center gap-1.5 text-xs text-muted-foreground">
          <GitPullRequest class="size-3.5 shrink-0" :class="page ? 'text-success-fg' : ''" />
          <template v-if="page"
            ><span class="shrink-0 font-medium text-foreground tabular-nums"
              >{{ page.total }} open {{ page.total === 1 ? 'pull request' : 'pull requests' }}</span
            ><span aria-hidden="true">·</span><span class="truncate">updated {{ timeAgo(new Date(at).toISOString(), now) }}</span></template
          >
          <span v-else class="truncate">Pull requests</span>
          <Skeleton v-if="!page && status === 'loading' && connected !== false" class="h-2.5 w-12" />
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        class="text-muted-foreground"
        aria-label="Settings"
        title="Settings"
        @click="
          () => {
            settingsSection = undefined
            settingsOpen = true
          }
        "
        ><SettingsIcon
      /></Button>
      <Button variant="ghost" size="icon" class="text-muted-foreground" aria-label="Close" @click="emit('close')"><X /></Button>
    </header>

    <!-- One strip under the header, as in the review. -->
    <div v-if="connected !== false && status !== 'error'" class="flex shrink-0 flex-col border-b bg-sidebar">
      <div class="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-4">
        <InputGroup class="h-7 w-60 max-w-full rounded-md bg-background shadow-none">
          <InputGroupAddon><Search class="size-3.5" /></InputGroupAddon>
          <InputGroupInput
            v-model="text"
            class="text-xs md:text-xs"
            placeholder="Filter by title, branch, author"
            aria-label="Filter pull requests"
            :disabled="!page"
            @keydown.esc="onSearchEscape"
          />
        </InputGroup>
        <template v-if="page">
          <SegmentedTabs v-model="show" :options="shows" label="Show" />
          <PullFilterMenu v-model="filters" :pulls="pulls" :ci="ci" />
        </template>
        <Skeleton v-else class="h-7 w-80 max-w-full" />
        <span class="ml-auto flex flex-wrap items-center gap-2.5">
          <template v-if="page">
            <Button
              variant="ghost"
              size="icon-xs"
              :class="TOOL_ICON"
              aria-label="Refresh"
              title="Refresh"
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
          </template>
          <PullGroupMenu :model-value="how" :scope="list.scope" @update:model-value="(v) => store.groupBy(list.scope, v)" />
          <DensityToggle :model-value="view.density" @update:model-value="store.setDensity" />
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

    <AutoOpenTip v-if="connected && page" setting="autoOpenList" :enabled="settings.autoOpenList" />
    <NoticeBar v-if="page && notice" :title="notice.title">
      <template #icon><component :is="notice.icon" :class="notice.tone" /></template>
      {{ notice.text }}
      <template #actions>
        <Button v-if="notice.token" size="sm" @click="openOptions('token')">Update token</Button>
        <Button v-else variant="outline" size="sm" @click="refresh">Try again</Button>
      </template>
    </NoticeBar>

    <main class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4">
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
          :count="picked.length"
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

    <SettingsSheet v-model:open="settingsOpen" :section="settingsSection" />
  </div>

  <ReviewPanel v-if="reviewing" :key="prKey(refOf(reviewing))" :pr="refOf(reviewing)" @close="emit('close')">
    <template #lead>
      <div class="order-1 flex shrink-0 items-center gap-1 @min-[640px]:order-none">
        <Button variant="ghost" size="icon-sm" aria-label="Back to the list" title="Back to the list" @click="reviewing = null"
          ><ArrowLeft
        /></Button>
        <div v-if="position >= 0" class="flex items-center text-xs text-muted-foreground">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Previous pull request"
            title="Previous pull request"
            :disabled="position === 0"
            @click="step(-1)"
            ><ChevronUp
          /></Button>
          <span class="tabular-nums">{{ position + 1 }}/{{ order.length }}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next pull request"
            title="Next pull request"
            :disabled="position === order.length - 1"
            @click="step(1)"
            ><ChevronDown
          /></Button>
        </div>
      </div>
    </template>
  </ReviewPanel>
</template>
