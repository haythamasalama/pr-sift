<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import {
  ArrowLeft,
  ChevronsDownUp,
  ChevronsUpDown,
  FileQuestionMark,
  FolderOpen,
  Hourglass,
  KeyRound,
  TextSearch,
  WifiOff,
} from '@lucide/vue'
import {
  buildTree,
  cleanSavedFilters,
  findMatches,
  findNames,
  folderChip,
  nameSpots,
  normalizeExtension,
  patternsFromView,
} from '@pr-sift/core'
import { HEAD_ICON, PAGE_HEAD, TOOL_ICON } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Popover, PopoverAnchor } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import FilesSkeleton from '../../components/FilesSkeleton.vue'
import NoticeBar from '../../components/NoticeBar.vue'
import SearchField from '../../components/SearchField.vue'
import { openOptions } from '../../lib/extension'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting } from '../../lib/settings'
import type { Settings } from '../../lib/types'
import SidePane from '../nav/SidePane.vue'
import { usePane } from '../nav/pane'
import { usePanelFiles } from '../nav/shell'
import type { CodeSpot } from '../nav/views'
import { useFileFilter } from '../filters/useFileFilter'
import LoadProblem from '../review/LoadProblem.vue'
import { tokenRejected, watchToken } from '../review/github'
import { useConnection } from '../review/useConnection'
import BranchMenu from './BranchMenu.vue'
import CodeCard from './CodeCard.vue'
import CodeFilter from './CodeFilter.vue'
import CodePath from './CodePath.vue'
import CodeSearch from './CodeSearch.vue'
import CodeSkeleton from './CodeSkeleton.vue'
import CodeStack from './CodeStack.vue'
import FileTabs from './FileTabs.vue'
import FindBar from './FindBar.vue'
import RepoTree from './RepoTree.vue'
import UsesCard from './UsesCard.vue'
import type { Mark, PickedName, Place } from './place'
import { readFile } from './source'
import { useCode } from './useCode'
import { MIN_QUERY, useCodeSearch } from './useCodeSearch'
import { useFileTabs } from './useFileTabs'
import { useFindKeys, walkResults } from './useFindKeys'
import { isInside, usePanelKeys } from './usePanelKeys'
import { useUses, type Use } from './useUses'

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
  search.hits.value.filter((hit) => visible.value.has(hit.path) && !(text.value && hit.path === place.value.path)),
)

const tree = computed(() => buildTree(filter.inScope.value))
const narrowed = computed(
  () => filter.scopes.value.length > 0 || !!filter.activePreset.value || filter.chips.value.some((chip) => chip.state === 'include'),
)

const current = computed(() => (place.value.kind === 'file' ? files.value.find((f) => f.filename === place.value.path) : undefined))
const inFolder = computed(() => {
  const { path } = place.value
  return path ? filter.inScope.value.filter((f) => f.filename.startsWith(path + '/')) : filter.inScope.value
})

/** The repository once it can be read. */
const open = computed(() => (status.value === 'loading' ? null : repoTree.value))

const main = useTemplateRef<HTMLElement>('main')
const samePath = (a: Pick<Place, 'kind' | 'path'>, b: Pick<Place, 'kind' | 'path'>) => a.kind === b.kind && a.path === b.path
const tabs = useFileTabs(page)
const many = computed(() => tabs.tabs.value.length > 1)
watch([place, status], () => status.value === 'ready' && tabs.show(place.value))

/** How far down each open file was left. */
const tops = new Map<string, number>()
const keyOf = ({ kind, path }: Pick<Place, 'kind' | 'path'>) => `${kind}:${path}`
const leave = () => main.value && tops.set(keyOf(place.value), main.value.scrollTop)
let arrivals = 0
/** A file that is still open comes back where it was left, and any other one starts at its top. */
async function arrive() {
  const mine = ++arrivals
  await nextTick()
  const open = new Set(tabs.tabs.value.map(keyOf))
  for (const key of tops.keys()) if (!open.has(key)) tops.delete(key)
  const top = tops.get(keyOf(place.value)) ?? 0
  main.value?.scrollTo({ top: 0 })
  // The file is drawn a moment after its header, and until then the page is too short.
  for (let frames = 0; top && frames < 60; frames++) {
    await new Promise(requestAnimationFrame)
    const el = main.value
    if (!el || mine !== arrivals) return
    if (el.scrollHeight - el.clientHeight >= top || frames === 59) return void el.scrollTo({ top })
  }
}
const tell = (how: { replace?: boolean } = {}) =>
  repoTree.value && emit('moved', { page, ref: repoTree.value.ref, place: place.value }, how)

/** What is looked for in the open file, and where in it the walk stands. */
const finding = shallowRef<{ words: string; line: number; col: number } | null>(null)
/** The use of a function on screen, while the bar walks them. */
const walking = shallowRef<Use | null>(null)
/** The name whose card is open. */
const picked = shallowRef<{ path: string; line: number; col: number } | null>(null)
/** Where the jumps started, for the arrow before the path. */
const trail = shallowRef<Place[]>([])
const nudge = shallowRef(0)

function endWalk() {
  finding.value = walking.value = picked.value = null
}

/** With `keep` the place gets a tab that stays. */
function go(next: Place, { replace = false, jump = false, keep = false } = {}) {
  endWalk()
  leave()
  arrivals++
  const before = place.value
  code.open(next)
  if (keep) tabs.keep(next)
  nudge.value++
  pane.done()
  if (samePath(before, next)) return void (next.line !== before.line && tell({ replace: replace || !jump }))
  if (!next.line) void arrive()
  tell({ replace })
}

function pickTab(tab: Pick<Place, 'kind' | 'path'>) {
  // A second press on a tab that is only for a look keeps it, so a double click does too.
  if (samePath(tab, place.value)) return tabs.keep(tab)
  const inRow = panel.value?.querySelector('[aria-label="Open files"]')?.matches(':focus-within')
  go({ kind: tab.kind, path: tab.path })
  // Each file has its own header, so the row that held the focus is gone.
  if (inRow) void nextTick(() => panel.value?.querySelector<HTMLElement>('[aria-label="Open files"] [aria-current]')?.focus())
}
function closeTab(tab: Pick<Place, 'kind' | 'path'>) {
  if (!many.value) return
  const here = samePath(tab, place.value)
  const beside = tabs.close(tab)
  if (here && beside) go({ kind: beside.kind, path: beside.path }, { replace: true })
}
/** Goes on from a place in the code, which the arrow leads back to. */
function jump(next: Place, from: Place = place.value, { keep = false } = {}) {
  if (!samePath(from, next) || from.line !== next.line) trail.value = [...trail.value, from]
  go(next, { jump: true, keep })
}
function goBack() {
  const last = trail.value.at(-1)
  if (!last) return
  trail.value = trail.value.slice(0, -1)
  go(last, { jump: true })
}
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const backTo = computed(() => {
  const last = trail.value.at(-1)
  return last && `Back to ${nameOf(last.path) || page.repo}`
})

/** The open file as lines. Null for a picture, a folder, or while it is read. */
const text = shallowRef<string[] | null>(null)
const reading = shallowRef(false)
watch(
  [current, repoTree],
  async ([file, from]) => {
    text.value = null
    reading.value = !!file
    if (!file || !from) return
    const content = await readFile(page, from, file.filename).catch(() => null)
    if (current.value !== file || repoTree.value !== from) return
    text.value = content?.kind === 'text' ? content.lines : null
    reading.value = false
  },
  { immediate: true },
)

const here = computed(() => {
  const wanted = settledWords.value.trim()
  return text.value && (wanted.length < MIN_QUERY ? [] : findMatches(text.value, wanted))
})
const found = computed(() => (finding.value && text.value ? findMatches(text.value, finding.value.words) : []))
/** The first match from where the walk stands, as the words change under it. */
const foundAt = computed(() => {
  const from = finding.value
  if (!from) return -1
  const at = found.value.findIndex((m) => m.line > from.line || (m.line === from.line && m.col >= from.col))
  return at < 0 && found.value.length ? 0 : at
})
const findWords = computed({
  get: () => finding.value?.words ?? '',
  set: (next) => finding.value && (finding.value = { ...finding.value, words: next }),
})

const plural = (n: number, one: string) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`
/** What stands beside the path. */
const size = computed(() =>
  place.value.kind === 'folder' ? plural(inFolder.value.length, 'file') : plural(text.value?.length ?? 0, 'line'),
)

const names = useUses(page, repoTree)
const walkAt = computed(() => {
  const at = walking.value
  return at ? names.uses.value.findIndex((use) => use.path === at.path && use.line === at.line && use.col === at.col) : -1
})

const marks = computed(() => {
  const byLine = new Map<number, Mark[]>()
  const add = (line: number, mark: Mark) => byLine.set(line, [...(byLine.get(line) ?? []), mark])
  if (finding.value) {
    const { length } = finding.value.words
    found.value.forEach((m, i) => add(m.line, { from: m.col, to: m.col + length, kind: i === foundAt.value ? 'now' : 'hit' }))
  } else if (current.value && text.value && (walking.value || picked.value)) {
    const { value: name } = names.name
    for (const { line, col } of nameSpots(text.value, current.value.filename, name)) {
      const isNow = walking.value?.line === line && walking.value.col === col
      add(line, { from: col, to: col + name.length, kind: isNow ? 'now' : 'same' })
    }
  }
  return byLine
})
const foundLine = computed(() => found.value[foundAt.value]?.line)
const focus = computed(() => foundLine.value ?? place.value.line ?? 0)
const lit = computed(() => (foundLine.value && foundLine.value !== place.value.line ? 0 : place.value.line))

const bar = useTemplateRef('bar')
function startFind() {
  if (finding.value) return void bar.value?.focus()
  walking.value = picked.value = null
  finding.value = { words: '', line: place.value.line ?? 1, col: 0 }
}
function step(by: 1 | -1) {
  if (finding.value) {
    const all = found.value
    const next = all[(foundAt.value + by + all.length) % all.length]
    if (next) finding.value = { ...finding.value, line: next.line, col: next.col }
    nudge.value++
  } else if (walking.value) {
    const all = names.uses.value
    const next = all[(walkAt.value + by + all.length) % all.length]
    if (next) walk(next, { replace: true })
  }
}

/** A result of the search box: its words stay marked, and the bar walks them from there. */
function openHit(to: Place, col = 0) {
  const words = (to.path === place.value.path ? settledWords.value : search.searched.value).trim()
  if (samePath(to, place.value)) go(to)
  else jump(to, place.value, { keep: held.value })
  finding.value = { words, line: to.line ?? 1, col }
}

function walk(use: Use, how: { replace?: boolean } = {}) {
  const to: Place = { kind: 'file', path: use.path, line: use.line }
  if (how.replace) go(to, how)
  else leaveFor(to)
  walking.value = use
}
/** Where the name was pressed. A folder is a page of its own, so the way back leads to it. */
function pickedPlace(): Place {
  const at = picked.value
  return at && place.value.kind === 'file' ? { kind: 'file', path: at.path, line: at.line } : place.value
}

/** Goes to where a name leads. The file it was pressed in stays open. */
function leaveFor(to: Place) {
  if (!samePath(to, place.value)) tabs.keep(place.value)
  jump(to, pickedPlace())
}

async function pick(path: string, { name, line, col, direct }: PickedName) {
  const again = picked.value?.path === path && picked.value.line === line && picked.value.col === col
  endWalk()
  if (again && !direct) return
  const spot = { path, line, col }
  picked.value = spot
  await names.look(name, path)
  if (!direct || picked.value !== spot) return
  const [only, more] = names.definitions.value
  if (only && !more && !(only.path === path && only.line === line)) define(only)
}
const define = (use: Use) => leaveFor({ kind: 'file', path: use.path, line: use.line })

// The code is drawn again while the card is open, so its anchor is looked up each time and not kept.
const symbolAt = ({ path, line, col }: { path: string; line: number; col: number }) =>
  main.value?.querySelector(`[data-file="${CSS.escape(path)}"] [data-at="${line}:${col}"]`)
let lastRect = new DOMRect()
const anchor = {
  getBoundingClientRect: () => (lastRect = (picked.value && symbolAt(picked.value)?.getBoundingClientRect()) || lastRect),
  get contextElement() {
    return main.value ?? undefined
  },
}
/** A press on the same name closes the card by itself. */
function onOutside(event: Event) {
  const press = (event as CustomEvent<{ originalEvent: Event }>).detail.originalEvent.composedPath()[0]
  if (picked.value && press instanceof Element && press.closest('[data-at]') === symbolAt(picked.value)) event.preventDefault()
}

const panel = useTemplateRef<HTMLElement>('panel')
useFindKeys(panel, {
  canFind: () => active && !!text.value,
  isOpen: () => active && !!(finding.value || walking.value),
  open: startFind,
  close: endWalk,
})
usePanelKeys(panel, (e) => {
  if (!active || !many.value || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  // On a Mac these keys type a letter, and a box is for typing.
  if (isInside(e, 'input, textarea, [role="dialog"], [role="menu"]')) return
  const tab = /^Digit[1-9]$/.test(e.code) ? tabs.tabs.value[+e.code.slice(5) - 1] : undefined
  if (!tab && e.code !== 'KeyW') return
  e.preventDefault()
  if (!tab) closeTab(place.value)
  else if (!samePath(tab, place.value)) pickTab(tab)
})
const FIND_KEYS = /Mac|iP/.test(navigator.platform) ? '⌘F' : 'Ctrl+F'

async function switchBranch(name: string) {
  endWalk()
  trail.value = []
  await code.switchBranch(name)
  if (repoTree.value?.ref === name) tell()
}
// Back, Forward and "Open in Code" name a place from outside.
watch(
  () => spot,
  async (next) => {
    const before = place.value
    endWalk()
    leave()
    arrivals++
    await code.visit(next)
    // The browser's Back took the step that the arrow offers.
    const last = trail.value.at(-1)
    if (last) trail.value = samePath(last, place.value) ? trail.value.slice(0, -1) : []
    if (!samePath(before, place.value) && !place.value.line) void arrive()
  },
)
const openFolder = (path: string) => go({ kind: 'folder', path })

function onEnter() {
  const first = findNames(filter.inScope.value, words.value)[0]
  if (first) go({ kind: 'file', path: first.filename })
  else void search.search()
}

const sidebar = useTemplateRef('sidebar')
/** Cmd or Ctrl was held on the press in the files, which asks for a tab that stays. */
const held = shallowRef(false)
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

const pane = usePane()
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
          <div class="min-h-0 flex-1" @keydown="onArrows" @click.capture="held = $event.metaKey || $event.ctrlKey" @dblclick="onTwice">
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
              @open="go($event, { keep: held })"
              @hide-folder="(path) => filter.toggleChip(folderChip(path), true)"
            />
            <CodeSearch
              v-if="searching"
              :words="settledWords"
              :here="here"
              :at="finding?.words === settledWords.trim() ? foundAt : -1"
              :named="named"
              :hits="hits"
              :status="search.status.value"
              :problem="search.problem.value"
              :query="search.searched.value"
              :place="place"
              :beyond="search.beyond.value"
              :only-on="open.ref === open.defaultBranch ? '' : open.defaultBranch"
              @open="go($event, { keep: held })"
              @open-hit="openHit"
              @retry="search.search"
            />
          </div>
        </template>
      </SidePane>

      <div class="flex min-w-0 flex-1 flex-col" :style="{ '--page-start': pane.beside.value ? '20px' : '52px' }">
        <main ref="main" class="min-h-0 flex-1 overflow-auto">
          <CodeSkeleton v-if="!open" />
          <CodeCard
            v-else-if="current"
            :key="current.filename"
            alone
            :file="current"
            :repo="page"
            :tree="open"
            :line="lit"
            :focus="focus"
            :nudge="nudge"
            :marks="marks"
            :as-code="!!finding || !!walking"
            :heading="place.heading"
            @open="go"
            @open-folder="openFolder"
            @pick="pick(current.filename, $event)"
          >
            <template #start>
              <Button
                v-if="backTo"
                variant="ghost"
                size="icon"
                :class="[HEAD_ICON, '-ml-2']"
                :title="backTo"
                aria-label="Back"
                @click="goBack"
                ><ArrowLeft
              /></Button>
            </template>
            <template #path
              ><FileTabs :tabs="tabs.tabs.value" :place="place" :root="page.repo" @pick="pickTab" @close="closeTab"
            /></template>
            <template #tools>
              <FindBar v-if="finding" ref="bar" v-model="findWords" :at="foundAt + 1" :total="found.length" @step="step" @close="endWalk" />
              <FindBar
                v-else-if="walking"
                :name="names.name.value"
                :at="walkAt + 1"
                :total="names.uses.value.length"
                @step="step"
                @close="endWalk"
              />
              <Button
                v-else-if="text"
                variant="ghost"
                size="icon"
                :class="HEAD_ICON"
                :title="`Find in this file  ${FIND_KEYS}`"
                aria-label="Find in this file"
                @click="startFind"
                ><TextSearch
              /></Button>
            </template>
          </CodeCard>
          <template v-else-if="place.kind === 'file'">
            <div class="sticky top-0 z-10 bg-background" :class="PAGE_HEAD">
              <FileTabs :tabs="tabs.tabs.value" :place="place" :root="page.repo" @pick="pickTab" @close="closeTab" />
            </div>
            <Empty class="mx-auto mt-16 max-w-sm border-0">
              <EmptyHeader>
                <EmptyMedia variant="icon"><FileQuestionMark class="text-muted-foreground" /></EmptyMedia>
                <EmptyTitle class="text-sm">This file is not on {{ open.ref }}</EmptyTitle>
                <EmptyDescription class="font-mono text-xs break-all">{{ place.path }}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          </template>
          <CodeStack
            v-else
            :path="place.path"
            :files="inFolder"
            :repo="page"
            :tree="open"
            @open="go"
            @open-folder="openFolder"
            @pick="pick"
          >
            <template #path
              ><FileTabs :tabs="tabs.tabs.value" :place="place" :root="page.repo" @pick="pickTab" @close="closeTab"
            /></template>
          </CodeStack>
          <Popover :open="!!picked" @update:open="(on: boolean) => on || (picked = null)">
            <PopoverAnchor :reference="anchor" />
            <UsesCard
              v-if="picked && open"
              :key="`${picked.path}:${picked.line}:${picked.col}`"
              :name="names.name.value"
              :from="picked"
              :definitions="names.definitions.value"
              :uses="names.uses.value"
              :status="names.status.value"
              :problem="names.problem.value"
              :beyond="names.beyond.value"
              :only-on="open.ref === open.defaultBranch ? '' : open.defaultBranch"
              @define="define"
              @use="walk"
              @retry="names.retry"
              @outside="onOutside"
            />
          </Popover>
        </main>
        <footer class="flex h-[34px] shrink-0 items-center gap-2 border-t px-5 text-xs">
          <Skeleton v-if="!open" class="h-2.5 w-48" />
          <CodePath v-else :path="place.path" :root="page.repo" @open="openFolder" />
          <span v-if="open && (place.kind === 'folder' || text)" class="shrink-0 text-muted-foreground tabular-nums">{{ size }}</span>
          <Skeleton v-else-if="reading" class="h-2.5 w-12 shrink-0" />
        </footer>
      </div>
    </div>
  </div>
</template>
