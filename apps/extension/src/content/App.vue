<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { useGithubRefreshSignal } from '../features/review/useGithubRefreshSignal'
import { useAppearance } from '../features/appearance/useAppearance'
import { useGithubDark } from '../features/appearance/useGithubDark'
import LauncherButton from '../features/launcher/LauncherButton.vue'
import { useOpenRequests } from '../features/launcher/useOpenRequests'
import OpeningMoment from '../features/start/OpeningMoment.vue'
import { countOpen } from '../features/start/startState'
import { useStart } from '../features/start/useStart'
import { useStepTicks } from '../features/start/useStepTicks'
import { useUpdates } from '../features/updates/useUpdates'
import { canAnimate } from '../lib/motion'
import { portalTargetKey } from '../lib/portal'
import { getSettings, onSettingsChange } from '../lib/settings'
import type { PullItem } from '@pr-sift/core'
import { prKey, pullListKey, type PrRef, type PullListRef, type Settings } from '../lib/types'
import { asksForClosed, prFromPath, pullListFromPath } from '../lib/prPath'
import { prefetchPr } from '../features/review/pull'
import { prefetchPulls } from '../features/pulls/usePulls'
import PullListPanel from '../features/pulls/PullListPanel.vue'
import { hasToken } from '../features/review/github'
import ReviewPanel from '../features/review/ReviewPanel.vue'
import QuickMerge from '../features/quick-merge/QuickMerge.vue'

let timer = 0
const pr = shallowRef<PrRef | null>(null)
const list = shallowRef<PullListRef | null>(null)
// A pull request opened from the list, on top of it.
const reviewing = shallowRef<PullItem | null>(null)
const pageKey = computed(() => (pr.value ? prKey(pr.value) : list.value ? `list:${pullListKey(list.value)}` : ''))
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
const { ready: updateReady } = useUpdates()

const { loaded, learning, untouched } = useStart()
useStepTicks(learning)
const opening = shallowRef(false)
const startButton = () => rootEl.value?.querySelector('[data-start-button]')
const place = computed(() => {
  if (pr.value) return 'pr'
  if (list.value) return 'list'
  // Someone who just installed PR Sift can be on any page, and has nothing else that says where it works.
  return untouched.value ? 'elsewhere' : null
})

function openByHand() {
  if (dead.value || (!pr.value && !list.value)) return false
  if (open.value) return true
  opening.value = Boolean(pr.value && untouched.value && rootEl.value && canAnimate(rootEl.value))
  open.value = true
  void countOpen()
  return true
}
const { takeHash } = useOpenRequests(openByHand)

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
  if (!next && !nextList) open.value = false
  if (loaded.value) takeHash()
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
  opening.value = false
  reviewing.value = null
}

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
    <LauncherButton
      v-if="place && (dead || !open)"
      :place="place"
      :dark="githubDark"
      :dead="dead"
      :update-ready="updateReady"
      :external-update="externalUpdate"
      @open="openByHand"
      @hover="prefetch"
    />
    <QuickMerge v-if="pr && !open && !dead" :key="`quick-${prKey(pr)}`" :pr="pr" :dark="githubDark" />
    <ReviewPanel
      v-if="pr && open && !dead"
      :key="prKey(pr)"
      :pr="pr"
      class="motion-safe:animate-review-in"
      :external-update="externalUpdate"
      @refreshed="acknowledged = githubRefresh"
      @close="close"
    />
    <PullListPanel
      v-if="list && open && !dead"
      :key="pullListKey(list)"
      v-model:reviewing="reviewing"
      class="motion-safe:animate-review-in"
      :list="list"
      @close="close"
    />
    <OpeningMoment v-if="opening && open" :target="startButton" @done="opening = false" />
    <div ref="portal" />
  </div>
</template>
