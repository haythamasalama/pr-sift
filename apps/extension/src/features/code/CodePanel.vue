<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import { ChevronsDownUp, ChevronsUpDown, FileQuestionMark, FolderOpen, Hourglass, KeyRound, WifiOff } from '@lucide/vue'
import { buildTree, cleanSavedFilters, findNames, folderChip, normalizeExtension, patternsFromView } from '@pr-sift/core'
import { TOOL_ICON } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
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
import UpdateNotice from '../updates/UpdateNotice.vue'
import BranchMenu from './BranchMenu.vue'
import CodeCard from './CodeCard.vue'
import CodeFilter from './CodeFilter.vue'
import CodeSearch from './CodeSearch.vue'
import CodeSkeleton from './CodeSkeleton.vue'
import CodeStack from './CodeStack.vue'
import RepoTree from './RepoTree.vue'
import type { Place } from './place'
import { useCode } from './useCode'
import { useCodeSearch } from './useCodeSearch'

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
const hits = computed(() => search.hits.value.filter((hit) => visible.value.has(hit.path)))
// Only a file opened from a result in the code has its words lit up.
const fromHit = shallowRef(false)
const marked = computed(() => (fromHit.value && search.status.value === 'ready' ? search.searched.value : ''))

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
const samePath = (a: Place, b: Place) => a.kind === b.kind && a.path === b.path
const toTop = () => void nextTick(() => main.value?.scrollTo({ top: 0 }))
const tell = (how: { replace?: boolean } = {}) =>
  repoTree.value && emit('moved', { page, ref: repoTree.value.ref, place: place.value }, how)

function go(next: Place, hit = false) {
  fromHit.value = hit
  const before = place.value
  code.open(next)
  pane.done()
  if (samePath(before, next)) return void (next.line !== before.line && tell({ replace: true }))
  if (!next.line) toTop()
  tell()
}
async function switchBranch(name: string) {
  await code.switchBranch(name)
  if (repoTree.value?.ref === name) tell()
}
// Back, Forward and "Open in Code" name a place from outside.
watch(
  () => spot,
  async (next) => {
    const before = place.value
    fromHit.value = false
    await code.visit(next)
    if (!samePath(before, place.value) && !place.value.line) toTop()
  },
)
const openFolder = (path: string) => go({ kind: 'folder', path })

function onEnter() {
  const first = findNames(filter.inScope.value, words.value)[0]
  if (first) go({ kind: 'file', path: first.filename })
  else void search.search()
}

// The arrow keys walk from the box through the results and back.
const sidebar = useTemplateRef('sidebar')
function onArrows(event: KeyboardEvent) {
  const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
  const rows = [...(sidebar.value?.el?.querySelectorAll<HTMLElement>('[data-search], [data-results] button') ?? [])]
  const at = rows.indexOf(event.target as HTMLElement)
  if (!by || at < 0 || rows.length < 2) return
  event.preventDefault()
  rows[Math.max(0, Math.min(rows.length - 1, at + by))]!.focus()
}
// Escape empties the box first, and only then closes PR Sift.
function onSearchEscape(event: KeyboardEvent) {
  if (!words.value) return
  event.stopPropagation()
  words.value = ''
}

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
    <UpdateNotice />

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
          <SearchField
            v-else
            v-model="words"
            label="Search files and code"
            data-search
            @keydown="onArrows"
            @keydown.enter="onEnter"
            @keydown.esc="onSearchEscape"
          />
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
          <div class="min-h-0 flex-1" @keydown="onArrows">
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
              :named="named"
              :hits="hits"
              :status="search.status.value"
              :problem="search.problem.value"
              :query="search.searched.value"
              :place="place"
              :beyond="search.beyond.value"
              :only-on="open.ref === open.defaultBranch ? '' : open.defaultBranch"
              @open="go"
              @open-hit="(at) => go(at, true)"
              @retry="search.search"
            />
          </div>
        </template>
      </SidePane>

      <main ref="main" class="min-h-0 min-w-0 flex-1 overflow-auto" :style="{ '--page-start': pane.beside.value ? '20px' : '52px' }">
        <CodeSkeleton v-if="!open" />
        <CodeCard
          v-else-if="current"
          :key="current.filename"
          alone
          :file="current"
          :repo="page"
          :tree="open"
          :line="place.line"
          :heading="place.heading"
          :query="marked"
          @open="go"
          @open-folder="openFolder"
        />
        <Empty v-else-if="place.kind === 'file'" class="mx-auto mt-16 max-w-sm border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon"><FileQuestionMark class="text-muted-foreground" /></EmptyMedia>
            <EmptyTitle class="text-sm">This file is not on {{ open.ref }}</EmptyTitle>
            <EmptyDescription class="font-mono text-xs break-all">{{ place.path }}</EmptyDescription>
          </EmptyHeader>
        </Empty>
        <CodeStack v-else :path="place.path" :files="inFolder" :repo="page" :tree="open" @open="go" @open-folder="openFolder" />
      </main>
    </div>
  </div>
</template>
