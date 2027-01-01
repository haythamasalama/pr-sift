<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowReactive, shallowRef, useTemplateRef, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { ChevronDown, ChevronUp, Columns2, X } from '@lucide/vue'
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
import EmptyHalf from './EmptyHalf.vue'
import PaneToggle from './PaneToggle.vue'
import ShellTools from './ShellTools.vue'
import SideBar from './SideBar.vue'
import SplitDrop from './SplitDrop.vue'
import SplitLine from './SplitLine.vue'
import TabStrip from './TabStrip.vue'
import { halfStyle, useTabDrag, type Side } from './halves'
import { createPane, paneKey } from './pane'
import { shellKey } from './shell'
import ProgressRing from '../review/ProgressRing.vue'
import { shortTitle, type BackTo, type FixedTab, type OpenTab, type PairOfTabs } from './tabItems'
import type { Navigation } from './useNavigation'
import { addressOf, listOf, sameRepo, tabKey, type View } from './views'

const { nav, externalUpdate = false } = defineProps<{ nav: Navigation; externalUpdate?: boolean }>()
const emit = defineEmits<{ refreshed: [] }>()

const base = nav.base.value!
const current = computed(() => tabKey(nav.view.value))
const kind = computed(() => nav.view.value?.kind)
const keyOf = (pr: PrRef) => tabKey({ kind: 'review', pr })
const narrow = useMediaQuery('(max-width: 900px)')

const { split } = nav
/** Two reviews share the page. A narrow window shows the one in use, and its tab leads to the other. */
const halved = computed(() => split.on.value && !narrow.value)

/** The list the Pull requests tab shows, or leads to from the other tabs. */
const list = computed(() => listOf(nav.pullsRepo.value))
const listKey = computed(() => pullListKey(list.value))

/**
 * What the page under the tabs shows. It follows them one frame later: a press marks its tab at once, also where a big
 * review needs a moment to come back.
 */
const at = computed(() => {
  if (kind.value === 'pulls') return `list:${listKey.value}`
  const { left, right } = (halved.value && split.pair.value) || {}
  // Both halves are on screen, whichever is in use and on whatever side.
  return left || right
    ? [left, right]
        .map((pr) => pr && keyOf(pr))
        .sort()
        .join(' ')
    : current.value
})
const shownAt = shallowRef(at.value)
const isShown = (key: string) => shownAt.value.split(' ').includes(key)
watch(at, (next) => void afterPaint(() => at.value === next && (shownAt.value = next)), { flush: 'post' })

// The tab that comes on screen fades in, so a move reads as one place turning into another and not as a jump.
const panel = useTemplateRef<HTMLElement>('panel')
watch(
  shownAt,
  () => {
    for (const el of panel.value?.querySelectorAll<HTMLElement>(':scope > [data-page]') ?? [])
      if (el.style.contentVisibility !== 'hidden' && canAnimate(el))
        el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: FADE, easing: EASE })
  },
  { flush: 'post' },
)

const { tabPlace } = useAppearance()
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

const pair = computed<PairOfTabs | undefined>(() => {
  const { left, right } = split.pair.value ?? {}
  const tabOf = (pr?: PrRef | null) => (pr && openTabs.value.find((tab) => tab.key === keyOf(pr))) || null
  return split.pair.value ? { on: split.on.value, left: tabOf(left), right: tabOf(right) } : undefined
})
const unpaired = computed(() => openTabs.value.filter((tab) => !split.sideOf(tab.pr)))
const { dragged, grab } = useTabDrag<OpenTab>({
  area: () => panel.value,
  at: () => (halved.value ? split.at.value : 50),
  drop: (tab, side) => split.put(tab.pr, side),
})
const sideFor = (pr: PrRef) => (halved.value ? split.sideOf(pr) : undefined)
function placeOf(pr: PrRef) {
  const side = sideFor(pr)
  return behind(!isShown(keyOf(pr))) ?? (side && halfStyle(side, split.at.value))
}
/** A press anywhere in a half makes it the one in use. */
const use = (pr: PrRef) => halved.value && split.sideOf(pr) && split.show(pr)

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
  [nav.view, split.pair],
  ([view]) => {
    if (!view) return
    if (view.kind === 'code') return void (codeSeen.value = true)
    if (view.kind === 'pulls') {
      walked.value = listKey.value
      if (!lists.value.some((l) => pullListKey(l) === walked.value)) lists.value = [...lists.value, list.value]
      return
    }
    const { left, right } = (split.on.value && split.pair.value) || {}
    for (const pr of [left, right, view.pr]) if (pr) recent = [prKey(pr), ...recent.filter((other) => other !== prKey(pr))].slice(0, KEEP)
    // The order stays as it is: a panel that moves in the page loses its scroll.
    const kept = alive.value.filter((pr) => recent.includes(prKey(pr)))
    const isNew = (pr?: PrRef | null): pr is PrRef => !!pr && !kept.some((other) => prKey(other) === prKey(pr))
    alive.value = [...kept, ...(split.on.value ? [left, right] : [view.pr]).filter(isNew)]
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
    :class="[side ? '' : 'flex-col', pane.dragging.value || dragged ? 'select-none' : '']"
    :style="{ '--shell-start': away ? '38px' : '0px', '--shell-end': away ? '36px' : '0px' }"
  >
    <component
      :is="side ? SideBar : TabStrip"
      :repo="repoOnScreen"
      :back="back"
      :fixed="fixed"
      :open="openTabs"
      :pair="pair"
      :splits="!narrow"
      :dragging="!!dragged"
      :current="current"
      v-bind="side ? {} : { narrow }"
      @pick="pick"
      @close="(tab: OpenTab) => nav.closeReview(tab.pr)"
      @back="nav.goBack"
      @near="near"
      @grab="grab"
      @split="(tab: OpenTab, side: Side) => split.put(tab.pr, side)"
      @swap="split.swap"
      @apart="split.apart"
    >
      <template #tools>
        <ShellTools :narrow="narrow" :side="side" :reviewing="kind === 'review'">
          <Button
            v-if="kind === 'review' && !narrow"
            variant="ghost"
            size="icon"
            class="size-8 text-muted-foreground"
            :class="halved ? 'bg-accent text-foreground' : ''"
            :aria-label="halved ? 'Back to one page' : 'Split the page'"
            :title="halved ? 'Back to one page' : 'Split the page'"
            :aria-pressed="halved"
            @click="halved ? split.apart() : split.open()"
            ><Columns2
          /></Button>
        </ShellTools>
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

    <!-- Beside the sidebar the page has round corners, and the sidebar's tone shows behind them. -->
    <div class="flex min-h-0 min-w-0 flex-1" :class="beside ? 'bg-toolbar' : ''">
      <div
        ref="panel"
        class="relative isolate min-w-0 flex-1 overflow-clip bg-background"
        :class="[beside ? 'rounded-l-(--page-radius) border-l border-(--tab-line)' : '', dragged ? 'pointer-events-none' : '']"
      >
        <CodePanel
          v-if="codeSeen && nav.spot.value"
          :key="repoKey(nav.spot.value.page)"
          data-page
          :style="behind(shownAt !== 'code')"
          :spot="nav.spot.value"
          :active="shownAt === 'code'"
          @moved="nav.codeMoved"
        />
        <PullListPanel
          v-for="l in lists"
          :key="pullListKey(l)"
          data-page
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
          data-page
          :style="placeOf(pr)"
          :pr="pr"
          :active="isShown(keyOf(pr))"
          :in-use="!sideFor(pr) || keyOf(pr) === current"
          :half="!!sideFor(pr)"
          :external-update="externalUpdate && isBase(pr)"
          @refreshed="isBase(pr) && emit('refreshed')"
          @facts="nav.reviews.update(pr, $event)"
          @pointerdown.capture="use(pr)"
          @focusin="use(pr)"
        >
          <template #lead>
            <div
              v-if="position >= 0 && !sideFor(pr)"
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
          <template #end>
            <Button
              v-if="sideFor(pr)"
              variant="ghost"
              size="icon"
              class="-ml-1 size-[30px] shrink-0 text-muted-foreground"
              aria-label="Close this side"
              title="Close this side · the tab stays"
              @click="split.leave(split.sideOf(pr)!)"
              ><X
            /></Button>
          </template>
        </ReviewPanel>
        <template v-if="halved">
          <EmptyHalf
            v-if="split.gap.value"
            :style="halfStyle(split.gap.value, split.at.value)"
            :tabs="unpaired"
            @choose="(tab) => split.put(tab.pr, split.gap.value!)"
            @pulls="nav.toPulls"
            @close="split.leave(split.gap.value)"
          />
          <SplitLine v-model="split.at.value" />
        </template>
        <SplitDrop v-if="dragged" :dragged="dragged" :at="halved ? split.at.value : 50">
          <ProgressRing small :done="dragged.tab.done" :total="dragged.tab.total" />
          <span class="shrink-0 tabular-nums">{{ dragged.tab.number }}</span>
          <span class="truncate font-normal">{{ shortTitle(dragged.tab.title) }}</span>
        </SplitDrop>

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
