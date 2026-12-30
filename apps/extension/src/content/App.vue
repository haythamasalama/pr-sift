<script setup lang="ts">
import { Check, RefreshCw } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import BrandMark from '../components/BrandMark.vue'
import BrandPulse from '../components/BrandPulse.vue'
import { useGithubRefreshSignal } from '../features/review/useGithubRefreshSignal'
import { useAppearance } from '../features/appearance/useAppearance'
import { useGithubDark } from '../features/appearance/useGithubDark'
import { useUpdates } from '../features/updates/useUpdates'
import { portalTargetKey } from '../lib/portal'
import { getSettings, onSettingsChange } from '../lib/settings'
import { codeFromPath, type CodePage, type PullItem } from '@pr-sift/core'
import { prKey, pullListKey, type PrRef, type PullListRef, type Settings } from '../lib/types'
import { asksForClosed, prFromPath, pullListFromPath } from '../lib/prPath'
import { prefetchPr } from '../features/review/pull'
import { prefetchPulls } from '../features/pulls/usePulls'
import PullListPanel from '../features/pulls/PullListPanel.vue'
import CodePanel from '../features/code/CodePanel.vue'
import { prefetchTree, repoKey } from '../features/code/source'
import { hasToken } from '../features/review/github'
import ReviewPanel from '../features/review/ReviewPanel.vue'
import QuickMerge from '../features/quick-merge/QuickMerge.vue'

let timer = 0
const pr = shallowRef<PrRef | null>(null)
const list = shallowRef<PullListRef | null>(null)
// A pull request opened from the list, on top of it.
const reviewing = shallowRef<PullItem | null>(null)
const pageKey = computed(() => (pr.value ? prKey(pr.value) : list.value ? `list:${pullListKey(list.value)}` : ''))
/** The repository code GitHub shows. PR Sift never opens over it by itself. */
const code = shallowRef<CodePage | null>(null)
const open = shallowRef(false)
const dead = shallowRef(false)
const { dark, rootAttrs, zoomStyle } = useAppearance()
const githubDark = useGithubDark()
const rootEl = useTemplateRef<HTMLElement>('root')
const portalEl = useTemplateRef<HTMLElement>('portal')
provide(portalTargetKey, portalEl)
const githubRefresh = useGithubRefreshSignal()
const acknowledged = shallowRef(false)
const externalUpdate = computed(() => githubRefresh.value && !acknowledged.value)
watch(githubRefresh, (present) => {
  if (!present) acknowledged.value = false
})
const { ready: updateReady, updated } = useUpdates()
const updateNote = computed(() => {
  if (updateReady.value) return `PR Sift ${updateReady.value} is ready`
  return updated.value ? `PR Sift was updated to ${updated.value.version}` : ''
})

// The address of each pull request opened from the list, so it can be copied, shared and reloaded, and Back returns to the
// list. GitHub's own page stays on the list behind it.
const opened = new Map<string, PullItem>()
const pathOf = (pull: PullItem) => new URL(pull.url).pathname

watch(reviewing, (next, before) => {
  if (!next) {
    if (opened.has(location.pathname)) history.back()
    return
  }
  const path = pathOf(next)
  opened.set(path, next)
  if (location.pathname === path) return
  // Previous and Next stay one step away from the list.
  if (before && opened.has(location.pathname)) history.replaceState(null, '', path)
  else history.pushState(null, '', path)
})

function onHistory() {
  const pull = list.value && opened.get(location.pathname)
  if (!pull || dead.value) return sync()
  reviewing.value = pull
  open.value = true
}

function sync() {
  if (!chrome.runtime?.id) {
    dead.value = true
    clearInterval(timer)
    return
  }
  if (list.value && opened.has(location.pathname)) return
  const next = prFromPath(location.pathname)
  const nextList = next ? null : pullListFromPath(location.pathname)
  if (prKey(next) !== prKey(pr.value)) pr.value = next
  if (pullListKey(nextList) !== pullListKey(list.value)) {
    list.value = nextList
    opened.clear()
    reviewing.value = null
    open.value = false
  }
  // Back from a pull request opened from the list.
  if (reviewing.value) reviewing.value = null
  const nextCode = next || nextList ? null : codeFromPath(location.pathname)
  if (repoKey(nextCode) !== repoKey(code.value)) open.value = false
  // The page an open panel was opened on stays, so moving in GitHub's history behind it does not reload it.
  if (!open.value) code.value = nextCode
  if (!next && !nextList && !nextCode) open.value = false
  maybeAutoOpen()
}

const auto = shallowRef<Pick<Settings, 'autoOpen'> | null>(null)
let decidedFor = ''
let stopWatchingSettings = () => {}

// Each page gets one automatic open, so closing PR Sift keeps it closed until the next pull request or list.
function maybeAutoOpen() {
  if (!auto.value || !pageKey.value || pageKey.value === decidedFor) return
  decidedFor = pageKey.value
  if (!auto.value.autoOpen || dead.value) return
  if (pr.value) open.value = true
  else if (!asksForClosed(location.search)) void openListWithToken(pageKey.value)
}

// Without a token the list can only ask for one, which should not cover GitHub's page unasked.
async function openListWithToken(key: string) {
  if ((await hasToken()) && pageKey.value === key) open.value = true
}

function close() {
  open.value = false
  reviewing.value = null
}

const reload = () => location.reload()

function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || rootEl.value?.querySelector('[role="dialog"], [role="menu"]')) return
  if (reviewing.value) reviewing.value = null
  else close()
}

// GitHub moves between pages without reloading. The Navigation API reports that at once; the timer covers browsers
// without it.
const navigation = (window as { navigation?: EventTarget }).navigation

async function prefetch() {
  if (dead.value) return
  if (pr.value) prefetchPr(pr.value)
  else if (code.value) prefetchTree(code.value)
  else if (list.value && (await hasToken()) && list.value) prefetchPulls(list.value)
}

onMounted(async () => {
  sync()
  timer = window.setInterval(sync, 800)
  navigation?.addEventListener('navigatesuccess', sync)
  window.addEventListener('popstate', onHistory)
  document.addEventListener('keydown', onKey)
  stopWatchingSettings = onSettingsChange((next) => (auto.value = next))
  auto.value = await getSettings()
  maybeAutoOpen()
})
onBeforeUnmount(() => {
  clearInterval(timer)
  navigation?.removeEventListener('navigatesuccess', sync)
  window.removeEventListener('popstate', onHistory)
  document.removeEventListener('keydown', onKey)
  stopWatchingSettings()
})
</script>

<template>
  <div ref="root" class="ps-root" :class="{ dark }" v-bind="rootAttrs" :style="zoomStyle">
    <div v-if="(pr || list || code) && (dead || !open)" class="ps-root" :class="{ dark: githubDark }">
      <Button
        variant="outline"
        :class="[
          'fixed right-5 bottom-5 z-30 h-9 gap-2 rounded-lg border-border bg-popover pr-3.5 pl-1.5 text-popover-foreground shadow-sm hover:border-muted-foreground/40 hover:bg-secondary active:bg-accent dark:border-border dark:bg-popover dark:hover:bg-secondary [&_svg]:size-3.5',
          dead ? 'border-destructive/40 text-destructive hover:text-destructive dark:border-destructive/40' : '',
        ]"
        :title="dead ? undefined : updateNote || undefined"
        @click="dead ? reload() : (open = true)"
        @pointerenter="prefetch"
        @focus="prefetch"
      >
        <BrandPulse class="size-6">
          <RefreshCw v-if="dead" />
          <BrandMark v-else class="size-3.5" />
        </BrandPulse>
        {{ dead ? 'Reload PR Sift' : 'PR Sift' }}
        <Badge
          v-if="externalUpdate && !dead"
          variant="outline"
          class="gap-1 border-transparent bg-attention/15 text-attention [&_svg]:size-3"
        >
          <RefreshCw /> Changed
        </Badge>
        <Badge
          v-else-if="updated && !updateReady && !dead"
          data-update-badge
          variant="outline"
          class="gap-1 border-transparent bg-success-fg/15 text-success-fg [&_svg]:size-3"
        >
          <Check /> {{ updated.version }}
          <span class="sr-only">{{ updateNote }}</span>
        </Badge>
        <span
          v-if="updateReady && !dead"
          data-update-dot
          class="absolute -top-1 -right-1 size-2.5 rounded-full bg-attention ring-2 ring-background"
        >
          <span class="sr-only">{{ updateNote }}</span>
        </span>
      </Button>
    </div>
    <QuickMerge v-if="pr && !open && !dead" :key="`quick-${prKey(pr)}`" :pr="pr" :dark="githubDark" />
    <ReviewPanel
      v-if="pr && open && !dead"
      :key="prKey(pr)"
      :pr="pr"
      :external-update="externalUpdate"
      @refreshed="acknowledged = githubRefresh"
      @close="close"
    />
    <PullListPanel v-if="list && open && !dead" :key="pullListKey(list)" v-model:reviewing="reviewing" :list="list" @close="close" />
    <CodePanel v-if="code && open && !dead" :key="repoKey(code)" :page="code" @close="close" />
    <div ref="portal" />
  </div>
</template>
