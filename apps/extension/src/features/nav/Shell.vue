<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowReactive, shallowRef, useTemplateRef, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { ChevronDown, ChevronUp, X } from '@lucide/vue'
import type { PullItem } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import CodeMark from '../../components/CodeMark.vue'
import PullRequestMark from '../../components/PullRequestMark.vue'
import { coverPage } from '../../lib/coverPage'
import { openOptions } from '../../lib/extension'
import { afterPaint } from '../../lib/idle'
import { canAnimate, EASE, FADE } from '../../lib/motion'
import { prKey, pullListKey, type PrFile, type PrRef, type PullListRef } from '../../lib/types'
import { useAppearance } from '../appearance/useAppearance'
import CodePanel from '../code/CodePanel.vue'
import { repoKey } from '../code/source'
import PullListPanel from '../pulls/PullListPanel.vue'
import { usePullCount } from '../pulls/usePullCount'
import { prefetchPulls } from '../pulls/usePulls'
import ReviewPanel from '../review/ReviewPanel.vue'
import { hasToken } from '../review/github'
import SettingsDialog from '../settings/SettingsDialog.vue'
import type { SettingsSectionId } from '../settings/sections'
import { settingsOpenerKey } from '../settings/useSettingsOpener'
import PaneToggle from './PaneToggle.vue'
import ShellTools from './ShellTools.vue'
import SideBar from './SideBar.vue'
import TabStrip from './TabStrip.vue'
import { createPane, paneKey } from './pane'
import { shellKey } from './shell'
import type { BackTo, FixedTab, OpenTab } from './tabItems'
import type { Navigation } from './useNavigation'
import { addressOf, listOf, sameRepo, tabKey, type View } from './views'

const { nav, externalUpdate = false } = defineProps<{ nav: Navigation; externalUpdate?: boolean }>()
const emit = defineEmits<{ refreshed: [] }>()

const base = nav.base.value!
const current = computed(() => tabKey(nav.view.value))
const kind = computed(() => nav.view.value?.kind)

/** The list the Pull requests tab shows, or leads to from the other tabs. */
const list = computed(() => listOf(nav.pullsRepo.value))
const listKey = computed(() => pullListKey(list.value))

/**
 * What the page under the tabs shows. It follows them one frame later: a press marks its tab at once, also where a big
 * review needs a moment to come back.
 */
const at = computed(() => (kind.value === 'pulls' ? `list:${listKey.value}` : current.value))
const shownAt = shallowRef(at.value)
watch(at, (next) => void afterPaint(() => at.value === next && (shownAt.value = next)), { flush: 'post' })

// The tab that comes on screen fades in, so a move reads as one place turning into another and not as a jump.
const panel = useTemplateRef<HTMLElement>('panel')
watch(
  shownAt,
  () => {
    const shown = [...(panel.value?.children ?? [])].find((el) => (el as HTMLElement).style.contentVisibility !== 'hidden')
    if (shown && canAnimate(shown)) shown.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: FADE, easing: EASE })
  },
  { flush: 'post' },
)

const { tabPlace } = useAppearance()
const narrow = useMediaQuery('(max-width: 900px)')
const side = computed(() => tabPlace.value === 'side' && !narrow.value)

const pane = createPane()
provide(paneKey, pane)
/** The tabs are on the side and put away, so the page starts at the edge and leaves room for the buttons over it. */
const away = computed(() => side.value && pane.hidden.value)
const beside = computed(() => side.value && !pane.hidden.value)

// The bar on screen is another one now, and whatever was open in the old one went with it. Everything fades in at its new
// place, and the keys keep working.
watch(
  side,
  () => {
    root.value?.focus({ preventScroll: true })
    for (const el of root.value?.children ?? [])
      if (canAnimate(el)) el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: FADE, easing: EASE })
  },
  { flush: 'post' },
)

const files = shallowRef<PrFile[]>()
provide(shellKey, { files, openCode: nav.openCode })

const pulls = usePullCount(() => list.value)
/** Each list as it is shown. Previous and Next walk the one that was on screen last. */
const orders = shallowReactive(new Map<string, PullItem[]>())
const walked = shallowRef('')
const order = computed(() => orders.get(walked.value) ?? [])

/** The repository of the tab on screen. The list of all repositories opens tabs of any of them. */
const repoOnScreen = computed(() => (kind.value === 'pulls' ? nav.pullsRepo.value : nav.codeRepo.value))
const fixed = computed<FixedTab[]>(() => {
  const all: FixedTab = {
    key: 'pulls',
    label: 'Pull requests',
    icon: PullRequestMark,
    href: addressOf(nav.pullsView.value),
    count: pulls.count.value,
    counting: pulls.counting.value,
  }
  const repo = nav.codeRepo.value
  if (!repo) return [all]
  const name = `${repo.owner}/${repo.repo}`
  const title = sameRepo(repo, repoOnScreen.value) ? undefined : name
  return [{ key: 'code', label: 'Code', title, icon: CodeMark, href: `/${name}` }, all]
})
const openTabs = computed<OpenTab[]>(() =>
  nav.shown.value.map((tab) => {
    const view: View = { kind: 'review', pr: tab.pr }
    return {
      ...tab,
      key: tabKey(view),
      number: sameRepo(tab.pr, base.repo) ? `#${tab.pr.number}` : `${tab.pr.repo}#${tab.pr.number}`,
      href: addressOf(view),
    }
  }),
)

/** The arrow says where it goes, since that depends on where the person came from. */
const back = computed<BackTo | undefined>(() => {
  const to = nav.back.value
  if (!to) return undefined
  const place =
    to.kind === 'review' ? `#${to.pr.number}` : to.kind === 'pulls' && to.repo ? `${to.repo.repo} pull requests` : 'all repositories'
  return { href: addressOf(to), title: `Back to ${place}` }
})

function pick(tab: FixedTab | OpenTab) {
  if (tab.key === 'code') nav.toCode()
  else if ('pr' in tab) nav.go({ kind: 'review', pr: tab.pr })
  else nav.toPulls()
}
async function near(tab: FixedTab) {
  const to = list.value
  if (tab.key === 'pulls' && !lists.value.some((l) => pullListKey(l) === pullListKey(to)) && (await hasToken())) prefetchPulls(to)
}

/**
 * A tab that is not on screen keeps its layout, so a review of hundreds of files is back at once. `display: none` would
 * have the browser lay all of it out again on every move, and `visibility`, which passes down, style all of it again.
 */
const behind = (away: boolean) => (away ? { contentVisibility: 'hidden', opacity: 0, zIndex: -1 } : undefined)

// A tab keeps its place, scroll and filters while another is on screen. Only the last few reviews do: each can hold
// thousands of lines.
const KEEP = 4
const codeSeen = shallowRef(false)
const lists = shallowRef<PullListRef[]>([])
const alive = shallowRef<PrRef[]>([])
let recent: string[] = []
watch(
  () => nav.view.value,
  (view) => {
    if (!view) return
    if (view.kind === 'code') return void (codeSeen.value = true)
    if (view.kind === 'pulls') {
      walked.value = listKey.value
      if (!lists.value.some((l) => pullListKey(l) === walked.value)) lists.value = [...lists.value, list.value]
      return
    }
    const key = prKey(view.pr)
    recent = [key, ...recent.filter((other) => other !== key)].slice(0, KEEP)
    // The order stays as it is: a panel that moves in the page loses its scroll.
    const kept = alive.value.filter((pr) => recent.includes(prKey(pr)))
    alive.value = kept.some((pr) => prKey(pr) === key) ? kept : [...kept, view.pr]
  },
  { immediate: true },
)
watch(
  () => nav.reviews.tabs.value,
  (tabs) => {
    const open = new Set(tabs.map((tab) => prKey(tab.pr)))
    if (alive.value.some((pr) => !open.has(prKey(pr)))) alive.value = alive.value.filter((pr) => open.has(prKey(pr)))
  },
)

const position = computed(() => {
  const view = nav.view.value
  return view?.kind === 'review' ? order.value.findIndex((pull) => tabKey(viewOf(pull)) === current.value) : -1
})
const viewOf = (pull: PullItem): View => ({ kind: 'review', pr: { owner: pull.owner, repo: pull.repo, number: pull.number } })
function openPull(pull: PullItem, instead?: PrRef) {
  nav.openReview({ owner: pull.owner, repo: pull.repo, number: pull.number }, pull.title, instead)
}
function step(by: number) {
  const view = nav.view.value
  const next = order.value[position.value + by]
  if (view?.kind === 'review' && next) openPull(next, view.pr)
}

// A review merged or closed in here is one less in the list.
const ended = computed(() => nav.reviews.tabs.value.filter((tab) => tab.state?.label === 'Merged' || tab.state?.label === 'Closed').length)
let recount = 0
watch(ended, () => {
  window.clearTimeout(recount)
  recount = window.setTimeout(() => void pulls.ask(), 1500)
})
onBeforeUnmount(() => window.clearTimeout(recount))

const isBase = (pr: PrRef) => base.view.kind === 'review' && nav.base.value?.key === prKey(pr)

const settingsOpen = shallowRef(false)
const settingsSection = shallowRef<SettingsSectionId>()
provide(settingsOpenerKey, (section) => {
  // The token is typed on PR Sift's own page, never inside GitHub's.
  if (section === 'token') return openOptions('token')
  settingsSection.value = section
  settingsOpen.value = true
})

const root = useTemplateRef<HTMLElement>('root')
let uncover = () => {}
onMounted(() => {
  uncover = coverPage()
  root.value?.focus({ preventScroll: true })
  void pulls.start()
})
onBeforeUnmount(() => uncover())
</script>

<template>
  <div
    ref="root"
    tabindex="-1"
    class="fixed inset-0 z-40 flex bg-background text-foreground outline-none"
    :class="[side ? '' : 'flex-col', pane.dragging.value ? 'select-none' : '']"
    :style="{ '--shell-start': away ? '38px' : '0px', '--shell-end': away ? '36px' : '0px' }"
  >
    <component
      :is="side ? SideBar : TabStrip"
      :repo="repoOnScreen"
      :back="back"
      :fixed="fixed"
      :open="openTabs"
      :current="current"
      v-bind="side ? {} : { narrow }"
      @pick="pick"
      @close="(tab: OpenTab) => nav.closeReview(tab.pr)"
      @back="nav.goBack"
      @near="near"
    >
      <template #tools>
        <ShellTools :narrow="narrow" :side="side" :reviewing="kind === 'review'" />
        <Button
          v-if="!side"
          variant="ghost"
          size="icon"
          class="ml-1.5 size-8 text-muted-foreground"
          aria-label="Close"
          title="Close · Esc"
          @click="nav.close"
          ><X
        /></Button>
      </template>
      <template v-if="!away" #close>
        <Button
          variant="ghost"
          size="icon"
          class="size-[30px] shrink-0 text-muted-foreground"
          aria-label="Close"
          title="Close · Esc"
          @click="nav.close"
          ><X
        /></Button>
      </template>
    </component>
    <PaneToggle v-if="side" :shown="!away" class="absolute top-[11px] left-3 z-40" @click="pane.toggle()" />

    <!-- Beside the sidebar the page has the round corners of the tabs, and the sidebar's tone shows behind them. -->
    <div class="flex min-h-0 min-w-0 flex-1" :class="beside ? 'bg-toolbar' : ''">
      <div
        ref="panel"
        class="relative isolate min-w-0 flex-1 overflow-clip bg-background"
        :class="beside ? 'rounded-l-(--tab-radius) border-l border-(--tab-line)' : ''"
      >
        <CodePanel
          v-if="codeSeen && nav.spot.value"
          :key="repoKey(nav.spot.value.page)"
          :style="behind(shownAt !== 'code')"
          :spot="nav.spot.value"
          :active="shownAt === 'code'"
          @moved="nav.codeMoved"
        />
        <PullListPanel
          v-for="l in lists"
          :key="pullListKey(l)"
          :style="behind(shownAt !== `list:${pullListKey(l)}`)"
          :list="l"
          :active="shownAt === `list:${pullListKey(l)}`"
          @open="openPull"
          @total="pulls.set($event, pullListKey(l))"
          @order="orders.set(pullListKey(l), $event)"
        />
        <ReviewPanel
          v-for="pr in alive"
          :key="prKey(pr)"
          :style="behind(shownAt !== tabKey({ kind: 'review', pr }))"
          :pr="pr"
          :active="shownAt === tabKey({ kind: 'review', pr })"
          :external-update="externalUpdate && isBase(pr)"
          @refreshed="isBase(pr) && emit('refreshed')"
          @facts="nav.reviews.update(pr, $event)"
        >
          <template #lead>
            <div
              v-if="position >= 0"
              class="order-1 -ml-1.5 flex shrink-0 items-center text-xs text-muted-foreground @min-[640px]:order-none"
            >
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
          </template>
        </ReviewPanel>

        <!-- With the sidebar put away nothing runs along the top, so each view's own bar leaves this corner free. -->
        <Button
          v-if="away"
          variant="ghost"
          size="icon"
          class="absolute top-[11px] right-2.5 z-40 size-[30px] text-muted-foreground"
          aria-label="Close"
          title="Close · Esc"
          @click="nav.close"
          ><X
        /></Button>
      </div>
    </div>

    <SettingsDialog v-model:open="settingsOpen" :section="settingsSection" :files="kind === 'pulls' ? undefined : files" />
  </div>
</template>
