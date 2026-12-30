<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import {
  FileQuestionMark,
  FolderOpen,
  FolderTree,
  Hourglass,
  KeyRound,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  WifiOff,
  X,
} from '@lucide/vue'
import { buildTree, cleanSavedFilters, findNames, folderChip, normalizeExtension, patternsFromView } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import NoticeBar from '../../components/NoticeBar.vue'
import { openOptions } from '../../lib/extension'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting } from '../../lib/settings'
import type { Settings } from '../../lib/types'
import FilterBar from '../filters/FilterBar.vue'
import { usePanelFiles, usePanelMax } from '../nav/shell'
import type { CodeSpot } from '../nav/views'
import { useFileFilter } from '../filters/useFileFilter'
import LoadProblem from '../review/LoadProblem.vue'
import { tokenRejected, watchToken } from '../review/github'
import { useConnection } from '../review/useConnection'
import { useResizable } from '../review/useResizable'
import UpdateNotice from '../updates/UpdateNotice.vue'
import BranchMenu from './BranchMenu.vue'
import CodeCard from './CodeCard.vue'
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
const filter = useFileFilter(files, settings, () => false)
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

const main = useTemplateRef<HTMLElement>('main')
const samePath = (a: Place, b: Place) => a.kind === b.kind && a.path === b.path
const toTop = () => void nextTick(() => main.value?.scrollTo({ top: 0 }))
const tell = (how: { replace?: boolean } = {}) =>
  repoTree.value && emit('moved', { page, ref: repoTree.value.ref, place: place.value }, how)

function go(next: Place, hit = false) {
  fromHit.value = hit
  const before = place.value
  code.open(next)
  if (compact.value) sidebarOpen.value = false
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
const sidebar = useTemplateRef<HTMLElement>('sidebar')
function onArrows(event: KeyboardEvent) {
  const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
  const rows = [...(sidebar.value?.querySelectorAll<HTMLElement>('[data-search], [data-results] button') ?? [])]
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

const compact = usePanelMax(900)
const sidebarOpen = shallowRef(false)
const sidebarSize = useResizable(DEFAULTS.sidebarWidth, 220, 760, (width) => saveSetting('sidebarWidth', width))
const RAIL = 44
const collapsed = shallowRef(false)
const sidebarWidth = computed(() => (collapsed.value ? RAIL : sidebarSize.width.value))
const searchInput = useTemplateRef<InstanceType<typeof Input>>('searchInput')

function hideSidebar() {
  if (compact.value) return void (sidebarOpen.value = false)
  collapsed.value = true
  void saveSetting('sidebarCollapsed', true)
}
async function showSidebar(focus = false) {
  collapsed.value = false
  void saveSetting('sidebarCollapsed', false)
  if (!focus) return
  await nextTick()
  ;(searchInput.value?.$el as HTMLInputElement | undefined)?.focus()
}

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
  sidebarSize.set(settings.value.sidebarWidth)
  collapsed.value = settings.value.sidebarCollapsed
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
  <div class="absolute inset-0 flex flex-col bg-background text-foreground">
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

    <CodeSkeleton v-if="status === 'loading'" :compact="compact" :sidebar-width="sidebarWidth" />

    <Empty v-else-if="isEmptyRepo" class="mx-auto mt-16 max-w-sm flex-none border-0">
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

    <template v-else-if="repoTree">
      <FilterBar
        v-model:show-hidden="filter.showHidden.value"
        browsing
        split-disabled
        diff-mode="unified"
        :review-mode="false"
        :hidden-count="filter.hiddenCount.value"
        :filters-active="filter.filtersActive.value"
        :chips="filter.chips.value"
        :presets="settings.presets"
        :active-preset="filter.activePreset.value?.name ?? ''"
        :hidden-presets="filter.hiddenPresets.value"
        :view-patterns="viewPatterns"
        :listed-count="filter.inScope.value.length"
        :viewed-in-view="[]"
        :quick="filter.smart.value.categories"
        :quick-selected="filter.scopes.value"
        @toggle-extension="filter.toggleChip"
        @reset-filters="resetFilters"
        @add-extension="addExtension"
        @remove-extension="removeExtension"
        @save-view="saveView"
        @select-preset="filter.togglePreset"
        @hide-preset="filter.hidePreset"
        @toggle-quick="filter.toggleScope"
      >
        <template #lead>
          <Button
            v-if="compact"
            variant="outline"
            size="icon-sm"
            class="size-[26px] shrink-0"
            aria-label="Toggle sidebar"
            title="Files and search"
            @click="sidebarOpen = !sidebarOpen"
          >
            <PanelLeft />
          </Button>
          <BranchMenu :repo="page" :current="repoTree.ref" :default-branch="repoTree.defaultBranch" @pick="switchBranch" />
        </template>
      </FilterBar>

      <div
        class="relative grid min-h-0 flex-1"
        :class="sidebarSize.dragging.value ? 'select-none' : ''"
        :style="{ gridTemplateColumns: compact ? '1fr' : `${sidebarWidth}px 1fr` }"
      >
        <div v-if="compact && sidebarOpen" class="absolute inset-0 z-20 bg-black/40" @click="sidebarOpen = false" />
        <aside
          v-show="!compact || sidebarOpen"
          ref="sidebar"
          class="flex min-h-0 flex-col border-r bg-sidebar"
          :class="compact ? 'absolute inset-y-0 left-0 z-30 w-[min(22rem,88vw)] shadow-xl' : 'relative'"
        >
          <div
            v-if="!compact && !collapsed"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            title="Drag to resize · double-click to reset"
            class="group/resize absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize transition-colors hover:bg-emphasis/25"
            :class="sidebarSize.dragging.value ? 'bg-emphasis/35' : ''"
            @pointerdown.prevent="sidebarSize.start"
            @dblclick="sidebarSize.set(DEFAULTS.sidebarWidth)"
          >
            <span
              class="absolute top-1/2 left-1/2 h-8 w-1 -translate-1/2 rounded-full bg-muted-foreground/50 transition-colors group-hover/resize:bg-emphasis"
            />
          </div>

          <nav v-if="!compact && collapsed" class="flex flex-col items-center gap-1 py-2" aria-label="Sidebar">
            <Button
              variant="ghost"
              size="icon"
              class="size-8 text-muted-foreground hover:text-foreground"
              title="Show sidebar"
              aria-label="Show sidebar"
              @click="showSidebar()"
              ><PanelLeftOpen
            /></Button>
            <span class="my-1 h-px w-5 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              class="size-8 text-muted-foreground hover:text-foreground"
              title="Search files and code"
              aria-label="Search files and code"
              @click="showSidebar(true)"
              ><Search
            /></Button>
            <Button
              variant="ghost"
              size="icon"
              class="size-8 text-muted-foreground hover:text-foreground"
              title="Files"
              aria-label="Show the files"
              @click="showSidebar()"
              ><FolderTree
            /></Button>
          </nav>

          <template v-else>
            <div class="flex shrink-0 items-center gap-1.5 px-3 pt-2.5 pb-1" @keydown="onArrows">
              <div class="relative flex flex-1 items-center">
                <Search class="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
                <Input
                  ref="searchInput"
                  v-model="words"
                  data-search
                  placeholder="Search files and code"
                  aria-label="Search files and code"
                  class="h-7 rounded-md bg-background pr-7 pl-7 text-xs shadow-none md:text-xs dark:bg-background"
                  @keydown.enter="onEnter"
                  @keydown.esc="onSearchEscape"
                />
                <Button v-if="words" variant="ghost" size="icon-xs" class="absolute right-0.5" aria-label="Clear search" @click="words = ''"
                  ><X
                /></Button>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                class="-mr-1 size-7 shrink-0 text-muted-foreground hover:text-foreground"
                title="Hide sidebar"
                aria-label="Hide sidebar"
                @click="hideSidebar"
                ><PanelLeftClose
              /></Button>
            </div>
            <div class="min-h-0 flex-1" @keydown="onArrows">
              <RepoTree
                v-show="!searching"
                :key="`${repoTree.ref}@${repoTree.at}`"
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
                :only-on="repoTree.ref === repoTree.defaultBranch ? '' : repoTree.defaultBranch"
                @open="go"
                @open-hit="(at) => go(at, true)"
                @retry="search.search"
              />
            </div>
          </template>
        </aside>

        <main ref="main" class="min-h-0 min-w-0 overflow-auto px-4 pb-4">
          <!-- Keeps a clean gap above a stuck file header, so code never shows above it. -->
          <div aria-hidden="true" class="sticky top-0 z-20 -mx-4 h-3 bg-background" />
          <div class="pt-1">
            <CodeCard
              v-if="current"
              :key="current.filename"
              alone
              :file="current"
              :repo="page"
              :tree="repoTree"
              :line="place.line"
              :heading="place.heading"
              :query="marked"
              @open="go"
              @open-folder="openFolder"
            />
            <Empty v-else-if="place.kind === 'file'" class="mx-auto mt-12 max-w-sm border-0">
              <EmptyHeader>
                <EmptyMedia variant="icon"><FileQuestionMark class="text-muted-foreground" /></EmptyMedia>
                <EmptyTitle class="text-sm">This file is not on {{ repoTree.ref }}</EmptyTitle>
                <EmptyDescription class="font-mono text-xs break-all">{{ place.path }}</EmptyDescription>
              </EmptyHeader>
            </Empty>
            <CodeStack v-else :path="place.path" :files="inFolder" :repo="page" :tree="repoTree" @open="go" @open-folder="openFolder" />
          </div>
        </main>
      </div>
    </template>
  </div>
</template>
