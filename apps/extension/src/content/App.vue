<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { useGithubRefreshSignal } from '../features/review/useGithubRefreshSignal'
import { useAppearance } from '../features/appearance/useAppearance'
import { useGithubDark } from '../features/appearance/useGithubDark'
import LauncherButton from '../features/launcher/LauncherButton.vue'
import { countOpen } from '../features/start/startState'
import { useStart } from '../features/start/useStart'
import { askForDueWelcome } from '../features/welcome/dueWelcome'
import { useUpdates } from '../features/updates/useUpdates'
import { onBackForward } from '../lib/backForward'
import { OPEN_HASH } from '../lib/links'
import { portalTargetKey } from '../lib/portal'
import { getSettings, onSettingsChange } from '../lib/settings'
import { prKey, type Settings } from '../lib/types'
import { asksForClosed } from '../lib/prPath'
import { prefetchPr } from '../features/review/pull'
import { prefetchPulls } from '../features/pulls/usePulls'
import { prefetchTree, repoKey } from '../features/code/source'
import { hasToken } from '../features/review/github'
import Hints from '../components/Hints.vue'
import Shell from '../features/nav/Shell.vue'
import { useNavigation } from '../features/nav/useNavigation'
import { listOf } from '../features/nav/views'
import QuickMerge from '../features/quick-merge/QuickMerge.vue'

let timer = 0
const nav = useNavigation()
const { base, open } = nav
/** The pull request GitHub's own page shows. */
const pr = computed(() => (base.value?.view.kind === 'review' ? base.value.view.pr : null))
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

const { loaded, untouched } = useStart()
const place = computed(() => {
  const kind = base.value?.view.kind
  if (kind) return kind === 'review' ? 'pr' : kind === 'pulls' ? 'list' : 'code'
  // Someone who just installed PR Sift can be on any page, and has nothing else that says where it works.
  return untouched.value ? 'elsewhere' : null
})

function openByHand() {
  if (dead.value || !base.value) return false
  if (open.value) return true
  nav.start()
  void countOpen()
  return true
}
watch(
  () => (base.value?.view.kind === 'code' ? '' : base.value?.key),
  (key) => key && void askForDueWelcome(),
)

/** A link from PR Sift's own pages asks for it with a hash. */
function takeHash() {
  if (location.hash !== OPEN_HASH || !base.value || base.value.view.kind === 'code') return
  openByHand()
  history.replaceState(history.state, '', location.pathname + location.search)
}

function sync() {
  if (!chrome.runtime?.id) {
    dead.value = true
    clearInterval(timer)
    return
  }
  const moved = nav.sync()
  if (loaded.value) takeHash()
  if (moved) maybeAutoOpen()
}

function onHistory(e: PopStateEvent) {
  if (dead.value) return
  nav.onHistory(e)
  sync()
}

const auto = shallowRef<Pick<Settings, 'autoOpen'> | null>(null)
let decidedFor = ''
let stopWatchingSettings = () => {}
let stopHistory = () => {}

// Each page gets one automatic open, so closing PR Sift keeps it closed until the next pull request or list. Code never
// opens by itself.
function maybeAutoOpen() {
  const page = base.value
  if (!auto.value || !page || page.view.kind === 'code' || page.key === decidedFor) return
  decidedFor = page.key
  if (!auto.value.autoOpen || dead.value || open.value) return
  if (page.view.kind === 'review') nav.start()
  else if (!asksForClosed(location.search)) void openListWithToken(page.key)
}

// Without a token the list can only ask for one, which should not cover GitHub's page unasked.
async function openListWithToken(key: string) {
  if ((await hasToken()) && base.value?.key === key && !open.value) nav.start()
}

function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !open.value || rootEl.value?.querySelector('[role="dialog"], [role="menu"]')) return
  nav.escape()
}

// GitHub moves between pages without reloading. The Navigation API reports that at once; the timer covers browsers
// without it.
const navigation = (window as { navigation?: EventTarget }).navigation

async function prefetch() {
  const page = base.value
  if (dead.value || !page) return
  if (page.view.kind === 'review') prefetchPr(page.view.pr)
  else if (page.view.kind === 'code') prefetchTree(page.view.spot.page)
  else if (await hasToken()) prefetchPulls(listOf(page.repo))
}

onMounted(async () => {
  sync()
  timer = window.setInterval(sync, 800)
  navigation?.addEventListener('navigatesuccess', sync)
  stopHistory = onBackForward(onHistory)
  document.addEventListener('keydown', onKey)
  stopWatchingSettings = onSettingsChange((next) => (auto.value = next))
  auto.value = await getSettings()
  maybeAutoOpen()
})
onBeforeUnmount(() => {
  clearInterval(timer)
  navigation?.removeEventListener('navigatesuccess', sync)
  stopHistory()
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
    <Shell
      v-if="base && open && !dead"
      :key="repoKey(base.repo)"
      :nav="nav"
      :external-update="externalUpdate"
      @refreshed="acknowledged = githubRefresh"
    />
    <Hints v-if="base && open && !dead" :root="rootEl" />
    <div ref="portal" />
  </div>
</template>
