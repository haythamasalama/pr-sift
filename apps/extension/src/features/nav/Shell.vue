<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { ChevronDown, ChevronUp, FolderTree, GitPullRequest, X } from '@lucide/vue'
import type { PullItem } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { coverPage } from '../../lib/coverPage'
import { openOptions } from '../../lib/extension'
import { canAnimate, EASE, FADE } from '../../lib/motion'
import { prKey, type PrFile, type PrRef } from '../../lib/types'
import { useAppearance } from '../appearance/useAppearance'
import CodePanel from '../code/CodePanel.vue'
import { repoKey } from '../code/source'
import PullListPanel from '../pulls/PullListPanel.vue'
import { readCachedPulls } from '../pulls/pullCache'
import { prefetchPulls } from '../pulls/usePulls'
import ReviewPanel from '../review/ReviewPanel.vue'
import { hasToken } from '../review/github'
import SettingsSheet from '../settings/SettingsSheet.vue'
import type { SettingsSectionId } from '../settings/sections'
import { settingsOpenerKey } from '../settings/useSettingsOpener'
import ShellTools from './ShellTools.vue'
import TabRail from './TabRail.vue'
import TabStrip from './TabStrip.vue'
import { shellKey } from './shell'
import type { FixedTab, OpenTab } from './tabItems'
import type { Navigation } from './useNavigation'
import { addressOf, listOf, sameRepo, tabKey, type View } from './views'

const { nav, externalUpdate = false } = defineProps<{ nav: Navigation; externalUpdate?: boolean }>()
const emit = defineEmits<{ refreshed: [] }>()

const base = nav.base.value!
const list = listOf(base.repo)
const current = computed(() => tabKey(nav.view.value))
const kind = computed(() => nav.view.value?.kind)

// The tab that comes on screen fades in, so a move reads as one place turning into another and not as a jump.
const panel = useTemplateRef<HTMLElement>('panel')
watch(
  current,
  () => {
    const shown = [...(panel.value?.children ?? [])].find((el) => (el as HTMLElement).style.display !== 'none')
    if (shown && canAnimate(shown)) shown.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: FADE, easing: EASE })
  },
  { flush: 'post' },
)

const { tabPlace } = useAppearance()
const narrow = useMediaQuery('(max-width: 900px)')
const side = computed(() => tabPlace.value === 'side' && !narrow.value)

// The rail and the frame's edge, when the tabs are on the side.
const RAIL = 242
const files = shallowRef<PrFile[]>()
provide(shellKey, { inset: computed(() => (side.value ? RAIL : 0)), files, openCode: nav.openCode })

const total = shallowRef<number>()
/** The list as it is shown, which Previous and Next walk. */
const order = shallowRef<PullItem[]>([])

const codeRepo = computed(() => nav.spot.value?.page ?? base.repo)
const fixed = computed<FixedTab[]>(() => {
  const pulls: FixedTab = {
    key: 'pulls',
    label: 'Pull requests',
    icon: GitPullRequest,
    href: addressOf({ kind: 'pulls' }, base.repo),
    count: total.value,
  }
  const repo = codeRepo.value
  if (!repo) return [pulls]
  const label = sameRepo(repo, base.repo) ? 'Code' : `Code · ${repo.repo}`
  return [{ key: 'code', label, icon: FolderTree, href: `/${repo.owner}/${repo.repo}` }, pulls]
})
const openTabs = computed<OpenTab[]>(() =>
  nav.shown.value.map((tab) => {
    const view: View = { kind: 'review', pr: tab.pr }
    return {
      ...tab,
      key: tabKey(view),
      number: base.repo ? `#${tab.pr.number}` : `${tab.pr.repo}#${tab.pr.number}`,
      href: addressOf(view, base.repo),
    }
  }),
)

function pick(tab: FixedTab | OpenTab) {
  if (tab.key === 'code') nav.toCode()
  else if ('pr' in tab) nav.go({ kind: 'review', pr: tab.pr })
  else nav.go({ kind: 'pulls' })
}
async function near(tab: FixedTab) {
  if (tab.key === 'pulls' && !visited.value.pulls && (await hasToken())) prefetchPulls(list)
}

// A tab keeps its place, scroll and filters while another is on screen. Only the last few reviews do: each can hold
// thousands of lines.
const KEEP = 4
const visited = shallowRef({ code: false, pulls: false })
const alive = shallowRef<PrRef[]>([])
let recent: string[] = []
watch(
  () => nav.view.value,
  (view) => {
    if (!view) return
    if (view.kind !== 'review') {
      if (!visited.value[view.kind]) visited.value = { ...visited.value, [view.kind]: true }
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
onMounted(async () => {
  uncover = coverPage()
  root.value?.focus({ preventScroll: true })
  total.value ??= (await readCachedPulls(list))?.total
})
onBeforeUnmount(() => uncover())
</script>

<template>
  <div
    ref="root"
    tabindex="-1"
    class="fixed inset-0 z-40 flex bg-frame text-foreground outline-none"
    :class="side ? '' : 'flex-col'"
    :style="{ '--shell-end': side ? '36px' : '0px' }"
  >
    <component
      :is="side ? TabRail : TabStrip"
      :repo="base.repo"
      :fixed="fixed"
      :open="openTabs"
      :current="current"
      v-bind="side ? {} : { narrow }"
      @pick="pick"
      @close="(tab: OpenTab) => nav.closeReview(tab.pr)"
      @near="near"
    >
      <template #tools>
        <ShellTools :href="nav.address.value" :narrow="narrow" @github="nav.toGithub" />
        <Button
          v-if="!side"
          variant="ghost"
          size="icon"
          class="size-[30px] text-muted-foreground"
          aria-label="Close"
          title="Close · Esc"
          @click="nav.close"
          ><X
        /></Button>
      </template>
    </component>

    <div class="flex min-h-0 min-w-0 flex-1" :class="[side ? 'py-1.5 pr-1.5' : narrow ? '' : 'px-1.5 pb-1.5']">
      <div ref="panel" class="relative min-w-0 flex-1 overflow-clip bg-background" :class="narrow ? '' : 'rounded-(--panel-radius)'">
        <CodePanel
          v-if="visited.code && nav.spot.value"
          v-show="kind === 'code'"
          :key="repoKey(nav.spot.value.page)"
          :spot="nav.spot.value"
          :active="kind === 'code'"
          @moved="nav.codeMoved"
        />
        <PullListPanel
          v-if="visited.pulls"
          v-show="kind === 'pulls'"
          :list="list"
          :active="kind === 'pulls'"
          @open="openPull"
          @total="total = $event"
          @order="order = $event"
        />
        <ReviewPanel
          v-for="pr in alive"
          v-show="current === tabKey({ kind: 'review', pr })"
          :key="prKey(pr)"
          :pr="pr"
          :active="current === tabKey({ kind: 'review', pr })"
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

        <!-- With the tabs on the side nothing runs along the top, so each view's own bar leaves this corner free. -->
        <Button
          v-if="side"
          variant="ghost"
          size="icon"
          class="absolute right-2.5 z-30 size-[30px] text-muted-foreground"
          :class="kind === 'review' ? 'top-[13px]' : 'top-[7px]'"
          aria-label="Close"
          title="Close · Esc"
          @click="nav.close"
          ><X
        /></Button>
      </div>
    </div>

    <SettingsSheet v-model:open="settingsOpen" :section="settingsSection" :files="kind === 'pulls' ? undefined : files" />
  </div>
</template>
