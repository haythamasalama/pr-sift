<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowReactive, shallowRef, useTemplateRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import { ChevronsDownUp, ChevronsUpDown, FolderOpen, Hourglass, KeyRound, WifiOff } from '@lucide/vue'
import { buildTree, cleanSavedFilters, findMatches, findNames, folderChip, normalizeExtension, patternsFromView } from '@pr-sift/core'
import { TOOL_ICON } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import FilesSkeleton from '../../components/FilesSkeleton.vue'
import NoticeBar from '../../components/NoticeBar.vue'
import SearchField from '../../components/SearchField.vue'
import { openOptions } from '../../lib/extension'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting } from '../../lib/settings'
import type { Settings } from '../../lib/types'
import FileIcon from '../icons/FileIcon.vue'
import SplitDrop from '../nav/SplitDrop.vue'
import SplitLine from '../nav/SplitLine.vue'
import { halfStyle, useTabDrag, type Side } from '../nav/halves'
import SidePane from '../nav/SidePane.vue'
import { usePane } from '../nav/pane'
import { usePanelFiles } from '../nav/shell'
import type { CodeSpot } from '../nav/views'
import { useFileFilter } from '../filters/useFileFilter'
import LoadProblem from '../review/LoadProblem.vue'
import { tokenRejected, watchToken } from '../review/github'
import { useConnection } from '../review/useConnection'
import BranchMenu from './BranchMenu.vue'
import CodePane from './CodePane.vue'
import CodeFilter from './CodeFilter.vue'
import CodeSearch from './CodeSearch.vue'
import RepoTree from './RepoTree.vue'
import { compareFiles } from './compare'
import type { Place } from './place'
import { useCode } from './useCode'
import { MIN_QUERY, useCodeSearch } from './useCodeSearch'
import { samePath, useFileTabs, type FileTab, type Spot } from './useFileTabs'
import { useFindKeys, walkResults } from './useFindKeys'
import { isInside, usePanelKeys } from './usePanelKeys'
import { useScrollTogether } from './useScrollTogether'

const { spot, active = true } = defineProps<{
  /** Where to go. The panel moves by itself after that, and says so. */
  spot: CodeSpot
  /** False while another tab is on screen. */
  active?: boolean
}>()
const emit = defineEmits<{ moved: [spot: CodeSpot, how: { replace?: boolean }] }>()
// A panel stays with one repository.
const page = spot.page

let stopWatchingSettings = () => {}
let stopWatchingToken = () => {}
onBeforeUnmount(() => {
  stopWatchingSettings()
  stopWatchingToken()
})

const code = useCode(spot)
const { tree: repoTree, place, status, problem } = code
const files = computed(() => repoTree.value?.files ?? [])
usePanelFiles(() => active, files)
const isEmptyRepo = computed(() => problem.value?.status === 409 || (status.value === 'ready' && !files.value.length))

const settings = shallowRef<Settings>(DEFAULTS)
// What a review leaves out, such as lock files, is part of the repository.
const everything = computed<Settings>(() => ({ ...settings.value, hide: [], hideStatuses: [] }))
const filter = useFileFilter(files, everything, () => false)
filter.reviewMode.value = false

// One box: the names are here already and show at once, the code is asked of GitHub after a pause. Empty, it leaves the tree.
const words = shallowRef('')
const settledWords = refDebounced(words, 120)
const named = computed(() => findNames(filter.inScope.value, settledWords.value))
const search = useCodeSearch(page, repoTree, words)
const searching = computed(() => !!settledWords.value.trim())
const visible = computed(() => new Set(filter.inScope.value.map((f) => f.filename)))
const hits = computed(() =>
  search.hits.value.filter((hit) => visible.value.has(hit.path) && !(view.value?.text && hit.path === place.value.path)),
)

const tree = computed(() => buildTree(filter.inScope.value))
const narrowed = computed(
  () => filter.scopes.value.length > 0 || !!filter.activePreset.value || filter.chips.value.some((chip) => chip.state === 'include'),
)

/** The repository once it can be read. */
const open = computed(() => (status.value === 'loading' ? null : repoTree.value))

const tabs = useFileTabs(page)
const { halves, now, at, isSplit } = tabs
// What is on screen in the half in use is where the Code tab is.
watch([place, status], () => status.value === 'ready' && tabs.show(place.value), { flush: 'sync' })

const pane = usePane()
/** The halves that fit. A narrow window has room for the one in use. */
const shown = computed(() => isSplit.value && !pane.compact.value)
const sideOf = (id: number): Side | undefined => (shown.value ? (halves.value[0]!.id === id ? 'left' : 'right') : undefined)
const views = shallowReactive(new Map<number, InstanceType<typeof CodePane>>())
const setView = (id: number, view: unknown) => (view ? views.set(id, view as InstanceType<typeof CodePane>) : views.delete(id))
const view = computed(() => views.get(now.value))

const tops = new Map<string, number>()
const tell = (how: { replace?: boolean } = {}) =>
  repoTree.value && emit('moved', { page, ref: repoTree.value.ref, place: place.value }, how)
/** After the halves changed by themselves: the address follows, without a step in the history. */
function follow() {
  const { place: next } = tabs.half()
  if (samePath(next, place.value)) return
  code.open(next)
  tell({ replace: true })
}
function use(id: number) {
  if (now.value === id) return
  now.value = id
  follow()
}

function openIn(id: number, next: Place, { replace = false, keep = false }) {
  use(id)
  const before = place.value
  if (keep) tabs.keep(next)
  code.open(next)
  pane.done()
  if (!samePath(before, next) || before.line !== next.line) tell({ replace })
}
/** From the files in the sidebar. With Alt it opens on the other side. */
function go(next: Place) {
  const press = held.value
  if (!press?.altKey || pane.compact.value) return view.value?.go(next, { keep: !!press && (press.metaKey || press.ctrlKey) })
  const other = tabs.other()
  if (!other) return splitOff(next, 'right')
  use(other.id)
  view.value?.go(next, { keep: true })
}

/** The halves are about to change, and a file that moves should not lose its place. */
const leaveAll = () => views.forEach((each) => each.leave())
function closeTab(id: number, tab: Spot) {
  use(id)
  const { tabs: row, place: on } = tabs.half()
  if (row.length < 2 && !isSplit.value) return
  const isOn = samePath(tab, on)
  if (isOn) view.value?.depart()
  tabs.take(tab, id)
  if (!halves.value.some((half) => half.tabs.some((other) => samePath(other, tab)))) tops.delete(`${tab.kind}:${tab.path}`)
  follow()
  if (isOn && now.value === id) void view.value?.arrive()
}
function splitOff(tab: Spot, side: Side, how: { copy?: boolean } = {}) {
  rearrange(() => tabs.split(tab, side, how))
}
function moveTab(tab: Spot, from: number, to: number, index?: number) {
  rearrange(() => tabs.move(tab, from, to, index))
}
function rearrange(change: () => void) {
  leaveAll()
  const before = new Map(halves.value.map((half) => [half.id, half.place]))
  change()
  follow()
  for (const { id, place: on } of halves.value) {
    const was = before.get(id)
    if (!was || samePath(was, on)) continue
    views.get(id)?.endWalk()
    void views.get(id)?.arrive()
  }
}

const area = useTemplateRef<HTMLElement>('area')
interface RowPlace {
  id: number
  index: number
}
let lastPlace: RowPlace | undefined
/** Where in a row of tabs the pointer is. */
function rowPlace(event: PointerEvent): RowPlace | undefined {
  for (const [id, { $el }] of views) {
    const row = ($el as HTMLElement).querySelector('[aria-label="Open files"]')
    const head = row?.getBoundingClientRect()
    const half = ($el as HTMLElement).getBoundingClientRect()
    if (!row || !head || event.clientY > head.bottom + 8 || event.clientX < half.left || event.clientX > half.right) continue
    const index = [...row.children].filter((tab) => {
      const box = tab.getBoundingClientRect()
      return event.clientX > box.left + box.width / 2
    }).length
    if (lastPlace?.id !== id || lastPlace.index !== index) lastPlace = { id, index }
    return lastPlace
  }
}
const { dragged, grab } = useTabDrag<{ tab: FileTab; from: number }, RowPlace>({
  area: () => area.value,
  at: () => (shown.value ? at.value : 50),
  place: rowPlace,
  dropAt: ({ tab, from }, to) => moveTab(tab, from, to.id, to.index),
  drop({ tab, from }, side) {
    if (!shown.value) return isSplit.value || pane.compact.value ? undefined : splitOff(tab, side)
    const target = halves.value[side === 'left' ? 0 : 1]!
    if (target.id !== from) moveTab(tab, from, target.id)
  },
})

/** The two files level with each other, and what only one of them has. */
const wantsDifferences = shallowRef(false)
const texts = computed(() => {
  const [left, right] = halves.value.map((half) => half.place.kind === 'file' && views.get(half.id)?.text)
  return shown.value && left && right ? ([left, right] as const) : null
})
const compared = computed(() => (wantsDifferences.value && texts.value ? compareFiles(...texts.value) : null))
const rowsOf = (id: number) => compared.value?.[halves.value[0]!.id === id ? 0 : 1]
watch(isSplit, (on) => on || (wantsDifferences.value = false))
useScrollTogether(
  () => (compared.value ? halves.value.map((half) => views.get(half.id)?.main) : []),
  () => view.value?.main,
)

const here = computed(() => {
  const wanted = settledWords.value.trim()
  const text = view.value?.text
  return text ? (wanted.length < MIN_QUERY ? [] : findMatches(text, wanted)) : null
})
const foundNow = computed(() => (view.value?.finding?.words === settledWords.value.trim() ? view.value.foundAt : -1))
function openHit(to: Place, col = 0) {
  const words = (to.path === place.value.path ? settledWords.value : search.searched.value).trim()
  view.value?.openHit(to, words, col, !!held.value && (held.value.metaKey || held.value.ctrlKey))
}

const panel = useTemplateRef<HTMLElement>('panel')
useFindKeys(panel, {
  canFind: () => active && !!view.value?.text,
  isOpen: () => active && !!view.value?.isWalking,
  open: () => view.value?.startFind(),
  close: () => view.value?.endWalk(),
})
usePanelKeys(panel, (e) => {
  if (!active || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  const { tabs: row } = tabs.half()
  if (row.length < 2 && !isSplit.value) return
  // On a Mac these keys type a letter, and a box is for typing.
  if (isInside(e, 'input, textarea, [role="dialog"], [role="menu"]')) return
  const tab = /^Digit[1-9]$/.test(e.code) ? row[+e.code.slice(5) - 1] : undefined
  if (!tab && e.code !== 'KeyW') return
  e.preventDefault()
  if (!tab) closeTab(now.value, place.value)
  else if (!samePath(tab, place.value)) view.value?.pickTab(tab)
})

async function switchBranch(name: string) {
  views.forEach((each) => each.reset())
  await code.switchBranch(name)
  if (repoTree.value?.ref === name) tell()
}
// Back, Forward and "Open in Code" name a place from outside.
watch(
  () => spot,
  async (next) => {
    const before = place.value
    view.value?.depart()
    await code.visit(next)
    await nextTick()
    view.value?.visited(before)
  },
)
function onEnter() {
  const first = findNames(filter.inScope.value, words.value)[0]
  if (first) go({ kind: 'file', path: first.filename })
  else void search.search()
}

// The corner buttons of the page lie over the halves that touch its edges.
const styleOf = (id: number) => {
  const side = sideOf(id)
  if (!side) return { gridColumn: '1 / 3' }
  return { ...halfStyle(side), ...(side === 'left' ? { '--shell-end': '0px' } : { '--page-start': '20px' }) }
}

const sidebar = useTemplateRef('sidebar')
/** The press in the files. With Cmd or Ctrl it asks for a tab that stays. */
const held = shallowRef<MouseEvent | null>(null)
function onTwice(event: MouseEvent) {
  if ((event.target as Element).closest('[aria-current], [data-results] button')) tabs.keep(place.value)
}
const onArrows = (event: KeyboardEvent) => walkResults(event, sidebar.value?.el)

function resetFilters() {
  words.value = ''
  return filter.resetFilters()
}

const viewPatterns = computed(() =>
  patternsFromView(
    filter.chips.value.filter((c) => c.state === 'include' && c.ext.startsWith('.')).map((c) => c.ext),
    [],
  ),
)
async function saveView(name: string) {
  const others = settings.value.presets.filter((p) => p.name.trim().toLowerCase() !== name.toLowerCase())
  const presets = cleanSavedFilters([...others, { name, include: viewPatterns.value }])
  settings.value = { ...settings.value, presets }
  await saveSetting('presets', presets)
}
async function setCustomExtensions(next: string[]) {
  settings.value = { ...settings.value, customExtensions: next }
  await saveSetting('customExtensions', next)
}
function addExtension(raw: string) {
  const ext = normalizeExtension(raw)
  if (ext && !settings.value.customExtensions.includes(ext)) return setCustomExtensions([...settings.value.customExtensions, ext])
}
const removeExtension = (ext: string) => setCustomExtensions(settings.value.customExtensions.filter((e) => e !== ext))

const treeView = useTemplateRef('treeView')

const { online, slow } = useConnection({
  status,
  problem,
  load: code.load,
  lostConnection: code.lostConnection,
  onBack: () => void code.load({ quiet: true }),
})

onMounted(async () => {
  stopWatchingSettings = onSettingsChange((next) => (settings.value = next))
  settings.value = await getSettings()
  filter.loadHiddenTypes(settings.value.hiddenTypes)
  stopWatchingToken = watchToken((present) => {
    if (!present) return
    // A new token may be what the list or the search was waiting for.
    if (status.value === 'error') void code.load()
    if (search.status.value === 'error') void search.search()
  })
  void code.load()
  if (code.resumed()) tell()
})
</script>

<template>
  <div
    ref="panel"
    class="absolute inset-0 flex flex-col bg-background text-foreground"
    :style="{ '--notice-start': 'var(--shell-start, 0px)', '--notice-end': 'var(--shell-end, 0px)' }"
  >
    <h2 class="sr-only">Code</h2>
    <NoticeBar v-if="!online && status === 'ready'" title="No internet connection">
      <template #icon><WifiOff class="text-attention" /></template>
      Files you already opened stay readable.
    </NoticeBar>
    <NoticeBar v-else-if="tokenRejected && status === 'ready'" title="Your GitHub token stopped working.">
      <template #icon><KeyRound class="text-destructive" /></template>
      You can keep reading. Searching inside files needs a new one.
      <template #actions><Button size="sm" @click="openOptions('token')">Update token</Button></template>
    </NoticeBar>
    <NoticeBar v-else-if="slow" title="Slow connection">
      <template #icon><Hourglass class="text-attention" /></template>
      GitHub is taking longer than usual to answer.
    </NoticeBar>

    <Empty v-if="isEmptyRepo" class="mx-auto mt-16 max-w-sm flex-none border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon"><FolderOpen class="text-muted-foreground" /></EmptyMedia>
        <EmptyTitle class="text-sm">This repository is empty</EmptyTitle>
      </EmptyHeader>
    </Empty>

    <LoadProblem
      v-else-if="status === 'error' && problem"
      what="code"
      :problem="problem"
      :owner="page.owner"
      :repo="page.repo"
      :url="`https://github.com/${page.owner}/${page.repo}`"
      @retry="code.load()"
    />

    <div v-else class="relative flex min-h-0 flex-1">
      <SidePane ref="sidebar" :pane="pane" :active="active">
        <template #search>
          <Skeleton v-if="!open" class="h-9 rounded-lg" />
          <SearchField v-else v-model="words" label="Search files and code" data-search @keydown="onArrows" @keydown.enter="onEnter" />
        </template>
        <FilesSkeleton v-if="!open" />
        <template v-else>
          <div class="flex h-[34px] shrink-0 items-center gap-0.5">
            <BranchMenu :repo="page" :current="open.ref" :default-branch="open.defaultBranch" @pick="switchBranch" />
            <CodeFilter
              :chips="filter.chips.value"
              :presets="settings.presets"
              :active-preset="filter.activePreset.value?.name"
              :hidden-presets="filter.hiddenPresets.value"
              :quick="filter.smart.value.categories"
              :quick-selected="filter.scopes.value"
              :view-patterns="viewPatterns"
              :active="filter.filtersActive.value"
              :listed="filter.inScope.value.length"
              :total="files.length"
              @toggle-type="filter.toggleChip"
              @add-type="addExtension"
              @remove-type="removeExtension"
              @select-preset="filter.togglePreset"
              @hide-preset="filter.hidePreset"
              @toggle-quick="filter.toggleScope"
              @save-view="saveView"
              @reset="resetFilters"
            />
            <span class="flex-1" />
            <Button
              variant="ghost"
              size="icon-xs"
              :class="TOOL_ICON"
              title="Expand all folders"
              aria-label="Expand all folders"
              @click="treeView?.setAll(true)"
              ><ChevronsUpDown
            /></Button>
            <Button
              variant="ghost"
              size="icon-xs"
              :class="TOOL_ICON"
              title="Collapse all folders"
              aria-label="Collapse all folders"
              @click="treeView?.setAll(false)"
              ><ChevronsDownUp
            /></Button>
          </div>
          <div class="min-h-0 flex-1" @keydown="onArrows" @click.capture="held = $event" @dblclick="onTwice">
            <RepoTree
              v-show="!searching"
              ref="treeView"
              :key="`${open.ref}@${open.at}`"
              :tree="tree"
              :total="files.length"
              :place="place"
              :narrowed="narrowed"
              :indent="settings.treeIndent"
              :guides="settings.treeGuides"
              @open="go"
              @hide-folder="(path) => filter.toggleChip(folderChip(path), true)"
            />
            <CodeSearch
              v-if="searching"
              :words="settledWords"
              :here="here"
              :at="foundNow"
              :named="named"
              :hits="hits"
              :status="search.status.value"
              :problem="search.problem.value"
              :query="search.searched.value"
              :place="place"
              :beyond="search.beyond.value"
              :only-on="open.ref === open.defaultBranch ? '' : open.defaultBranch"
              @open="go"
              @open-hit="openHit"
              @retry="search.search"
            />
          </div>
        </template>
      </SidePane>

      <div
        ref="area"
        class="relative grid min-w-0 flex-1 grid-cols-2"
        :class="dragged ? 'pointer-events-none select-none' : ''"
        :style="{ '--page-start': pane.beside.value ? '20px' : '52px' }"
      >
        <CodePane
          v-for="half in halves"
          v-show="!isSplit || shown || half.id === now"
          :key="half.id"
          :ref="(view) => setView(half.id, view)"
          class="absolute inset-0"
          :style="styleOf(half.id)"
          :repo="page"
          :half="half"
          :open="open"
          :listed="filter.inScope.value"
          :tops="tops"
          :side="sideOf(half.id)"
          :in-use="half.id === now"
          :splits="!isSplit && !pane.compact.value"
          :rows="rowsOf(half.id)"
          :comparing="texts && sideOf(half.id) === 'right' ? wantsDifferences : undefined"
          :drop-at="dragged?.place?.id === half.id ? dragged.place.index : undefined"
          @pointerdown.capture="use(half.id)"
          @focusin="use(half.id)"
          @open="(next, how) => openIn(half.id, next, how)"
          @keep="(spot) => tabs.keep(spot, half.id)"
          @close="(tab) => closeTab(half.id, tab)"
          @grab="(event, tab) => grab(event, { tab, from: half.id })"
          @split="(tab, side) => splitOff(tab, side)"
          @move="(tab) => moveTab(tab, half.id, tabs.other(half.id)!.id)"
          @copy="splitOff(half.place, 'right', { copy: true })"
          @join="rearrange(() => tabs.join(half.id))"
          @compare="wantsDifferences = !wantsDifferences"
        />
        <SplitLine v-if="shown" v-model="at" />
        <SplitDrop v-if="dragged" :dragged="dragged">
          <FileIcon :path="dragged.tab.tab.path" :folder="dragged.tab.tab.kind === 'folder'" />
          <span class="truncate">{{ dragged.tab.tab.path.split('/').at(-1) || page.repo }}</span>
        </SplitDrop>
      </div>
    </div>
  </div>
</template>
