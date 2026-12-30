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
import { onBackForward } from '../lib/backForward'
import { portalTargetKey } from '../lib/portal'
import { getSettings, onSettingsChange } from '../lib/settings'
import { prKey, type Settings } from '../lib/types'
import { asksForClosed } from '../lib/prPath'
import { prefetchPr } from '../features/review/pull'
import { prefetchPulls } from '../features/pulls/usePulls'
import { prefetchTree, repoKey } from '../features/code/source'
import { hasToken } from '../features/review/github'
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
const { ready: updateReady, updated } = useUpdates()
const updateNote = computed(() => {
  if (updateReady.value) return `PR Sift ${updateReady.value} is ready`
  return updated.value ? `PR Sift was updated to ${updated.value.version}` : ''
})

function sync() {
  if (!chrome.runtime?.id) {
    dead.value = true
    clearInterval(timer)
    return
  }
  if (nav.sync()) maybeAutoOpen()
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

const reload = () => location.reload()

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
  if (nav.takeStayClosed()) decidedFor = base.value?.key ?? ''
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
    <div v-if="base && (dead || !open)" class="ps-root" :class="{ dark: githubDark }">
      <Button
        variant="outline"
        :class="[
          'fixed right-5 bottom-5 z-30 h-9 gap-2 rounded-lg border-border bg-popover pr-3.5 pl-1.5 text-popover-foreground shadow-sm hover:border-muted-foreground/40 hover:bg-secondary active:bg-accent dark:border-border dark:bg-popover dark:hover:bg-secondary [&_svg]:size-3.5',
          dead ? 'border-destructive/40 text-destructive hover:text-destructive dark:border-destructive/40' : '',
        ]"
        :title="dead ? undefined : updateNote || undefined"
        @click="dead ? reload() : nav.start()"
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
    <Shell
      v-if="base && open && !dead"
      :key="repoKey(base.repo)"
      :nav="nav"
      :external-update="externalUpdate"
      @refreshed="acknowledged = githubRefresh"
    />
    <div ref="portal" />
  </div>
</template>
