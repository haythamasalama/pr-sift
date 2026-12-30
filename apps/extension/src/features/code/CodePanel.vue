<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { refDebounced, useMediaQuery } from '@vueuse/core'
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
  Settings as SettingsIcon,
  WifiOff,
  X,
} from '@lucide/vue'
import {
  buildTree,
  cleanSavedFilters,
  compactTree,
  folderChip,
  folderPaths,
  normalizeExtension,
  patternsFromView,
  treeRows,
  type CodePage,
} from '@pr-sift/core'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import NoticeBar from '../../components/NoticeBar.vue'
import { coverPage } from '../../lib/coverPage'
import { openOptions } from '../../lib/extension'
import { DEFAULTS, getSettings, onSettingsChange, saveSetting } from '../../lib/settings'
import type { Settings } from '../../lib/types'
import FilterBar from '../filters/FilterBar.vue'
import { useFileFilter } from '../filters/useFileFilter'
import LoadProblem from '../review/LoadProblem.vue'
import { tokenRejected, watchToken } from '../review/github'
import { useConnection } from '../review/useConnection'
import { useResizable } from '../review/useResizable'
import type { SettingsSectionId } from '../settings/sections'
import SettingsSheet from '../settings/SettingsSheet.vue'
import { settingsOpenerKey } from '../settings/useSettingsOpener'
import UpdateNotice from '../updates/UpdateNotice.vue'
import { useUpdates } from '../updates/useUpdates'
import BranchMenu from './BranchMenu.vue'
import CodeCard from './CodeCard.vue'
import CodeSearch from './CodeSearch.vue'
import CodeSkeleton from './CodeSkeleton.vue'
import CodeStack from './CodeStack.vue'
import RepoTree from './RepoTree.vue'
import type { Place } from './place'
import { useCode } from './useCode'
import { useCodeSearch } from './useCodeSearch'

const { page } = defineProps<{ page: CodePage }>()
const emit = defineEmits<{ close: [] }>()

let uncoverPage = () => {}
let stopWatchingSettings = () => {}
let stopWatchingToken = () => {}
onMounted(() => (uncoverPage = coverPage()))
onBeforeUnmount(() => {
  uncoverPage()
  stopWatchingSettings()
  stopWatchingToken()
})

const code = useCode(page)
const { tree: repoTree, place, status, problem } = code
const files = computed(() => repoTree.value?.files ?? [])
const isEmptyRepo = computed(() => problem.value?.status === 409 || (status.value === 'ready' && !files.value.length))

const settings = shallowRef<Settings>(DEFAULTS)
const filter = useFileFilter(files, settings, () => false)
filter.reviewMode.value = false

type SearchIn = 'names' | 'code'
const SEARCH_IN: { value: SearchIn; label: string }[] = [
  { value: 'names', label: 'File names' },
  { value: 'code', label: 'Inside files' },
]
const searchIn = shallowRef<SearchIn>('names')
const words = shallowRef('')
const settledWords = refDebounced(words, 120)
watch([settledWords, searchIn], ([text, where]) => (filter.query.value = where === 'names' ? text : ''))
const codeWords = computed(() => (searchIn.value === 'code' ? words.value : ''))
const search = useCodeSearch(page, repoTree, codeWords)
const visible = computed(() => new Set(filter.inScope.value.map((f) => f.filename)))
const hits = computed(() => search.hits.value.filter((hit) => visible.value.has(hit.path)))
const marked = computed(() => (searchIn.value === 'code' && search.status.value === 'ready' ? search.searched.value : ''))

const tree = computed(() => buildTree(filter.inScope.value))
const narrowed = computed(
  () =>
    !!filter.query.value.trim() ||
    filter.scopes.value.length > 0 ||
    !!filter.activePreset.value ||
    filter.chips.value.some((chip) => chip.state === 'include'),
)

const current = computed(() => (place.value.kind === 'file' ? files.value.find((f) => f.filename === place.value.path) : undefined))
const inFolder = computed(() => {
  const { path } = place.value
  return path ? filter.inScope.value.filter((f) => f.filename.startsWith(path + '/')) : filter.inScope.value
})

const main = useTemplateRef<HTMLElement>('main')
function go(next: Place) {
  const same = next.kind === place.value.kind && next.path === place.value.path
  code.open(next)
  if (compact.value) sidebarOpen.value = false
  if (!same && !next.line) void nextTick(() => main.value?.scrollTo({ top: 0 }))
}
const openFolder = (path: string) => go({ kind: 'folder', path })

function onEnter() {
  if (searchIn.value === 'code') return void search.search()
  filter.query.value = words.value
  const shown = compactTree(tree.value)
  const first = treeRows(shown, new Set(folderPaths(shown))).find((row) => row.kind === 'file')
  if (first && words.value.trim()) go({ kind: 'file', path: first.path })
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

const settingsOpen = shallowRef(false)
const settingsSection = shallowRef<SettingsSectionId | undefined>()
function openSettings(section?: SettingsSectionId) {
  // The token is typed on PR Sift's own page, never inside GitHub's.
  if (section === 'token') return openOptions('token')
  settingsSection.value = section
  settingsOpen.value = true
}
provide(settingsOpenerKey, openSettings)
const { ready: updateReady } = useUpdates()

const compact = useMediaQuery('(max-width: 900px)')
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
async function pickSearch(where: SearchIn) {
  searchIn.value = where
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
})
</script>

<template>
  <div class="fixed inset-0 z-40 flex flex-col bg-background text-foreground">
    <header class="flex min-h-14 items-center gap-3 border-b bg-sidebar px-3 py-2 sm:px-4">
      <Button
        v-if="compact"
        variant="outline"
        size="icon-sm"
        class="shrink-0"
        aria-label="Toggle sidebar"
        title="Files and search"
        @click="sidebarOpen = !sidebarOpen"
      >
        <PanelLeft />
      </Button>
      <Avatar class="size-7 rounded-md after:hidden">
        <AvatarImage :src="`https://github.com/${encodeURIComponent(page.owner)}.png?size=80`" alt="" class="rounded-md" />
        <AvatarFallback class="rounded-md text-xs uppercase">{{ page.owner.slice(0, 1) }}</AvatarFallback>
      </Avatar>
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 class="truncate text-sm leading-5 font-semibold" :title="`${page.owner}/${page.repo}`">{{ page.owner }}/{{ page.repo }}</h1>
        <div v-if="status === 'loading'" class="flex h-[18px] items-center gap-2">
          <Skeleton class="h-2.5 w-16" /><Skeleton class="h-2.5 w-14" />
        </div>
        <div v-else-if="repoTree && !isEmptyRepo" class="flex h-[18px] min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <BranchMenu :repo="page" :current="repoTree.ref" :default-branch="repoTree.defaultBranch" @pick="code.switchBranch" />
          <span class="shrink-0 tabular-nums">{{ files.length.toLocaleString() }} {{ files.length === 1 ? 'file' : 'files' }}</span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        class="relative shrink-0 text-muted-foreground"
        :aria-label="updateReady ? 'Settings, update ready' : 'Settings'"
        :title="updateReady ? `Settings · PR Sift ${updateReady} is ready` : 'Settings'"
        @click="openSettings(updateReady ? 'about' : undefined)"
      >
        <SettingsIcon />
        <span v-if="updateReady" class="absolute -top-1 -right-1 size-2 rounded-full bg-attention ring-2 ring-background" />
      </Button>
      <Button variant="ghost" size="icon" class="shrink-0 text-muted-foreground" aria-label="Close" @click="emit('close')"><X /></Button>
    </header>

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
      />

      <div
        class="relative grid min-h-0 flex-1"
        :class="sidebarSize.dragging.value ? 'select-none' : ''"
        :style="{ gridTemplateColumns: compact ? '1fr' : `${sidebarWidth}px 1fr` }"
      >
        <div v-if="compact && sidebarOpen" class="absolute inset-0 z-20 bg-black/40" @click="sidebarOpen = false" />
        <aside
          v-show="!compact || sidebarOpen"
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
              title="Search files"
              aria-label="Search files"
              @click="showSidebar(true)"
              ><Search
            /></Button>
            <Button
              variant="ghost"
              size="icon"
              class="size-8 text-muted-foreground hover:text-foreground"
              title="Tree"
              aria-label="Show the file tree"
              @click="showSidebar()"
              ><FolderTree
            /></Button>
          </nav>

          <template v-else>
            <div class="flex flex-col gap-2 border-b px-3.5 py-2.5">
              <div class="flex items-center gap-1.5">
                <div class="relative flex flex-1 items-center">
                  <Search class="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />
                  <Input
                    ref="searchInput"
                    v-model="words"
                    :placeholder="searchIn === 'names' ? 'Search files' : 'Search the code'"
                    :aria-label="searchIn === 'names' ? 'Search files' : 'Search the code'"
                    class="h-7 rounded-md bg-background pr-7 pl-7 text-xs shadow-none md:text-xs dark:bg-background"
                    @keydown.enter="onEnter"
                  />
                  <Button
                    v-if="words"
                    variant="ghost"
                    size="icon-xs"
                    class="absolute right-0.5"
                    aria-label="Clear search"
                    @click="words = ''"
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
              <div role="group" aria-label="Search in" class="flex gap-0.5 rounded-md bg-muted p-0.5">
                <Button
                  v-for="s in SEARCH_IN"
                  :key="s.value"
                  size="xs"
                  variant="ghost"
                  :aria-pressed="searchIn === s.value"
                  class="h-6 flex-1 rounded-sm text-xs text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs dark:aria-pressed:bg-accent"
                  @click="pickSearch(s.value)"
                  >{{ s.label }}</Button
                >
              </div>
            </div>
            <div class="min-h-0 flex-1">
              <RepoTree
                v-show="searchIn === 'names'"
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
                v-if="searchIn === 'code'"
                :hits="hits"
                :status="search.status.value"
                :problem="search.problem.value"
                :query="search.searched.value"
                :place="place"
                :beyond="search.beyond.value"
                :only-on="repoTree.ref === repoTree.defaultBranch ? '' : repoTree.defaultBranch"
                @open="go"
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
              :query="marked"
              @open-folder="openFolder"
            />
            <Empty v-else-if="place.kind === 'file'" class="mx-auto mt-12 max-w-sm border-0">
              <EmptyHeader>
                <EmptyMedia variant="icon"><FileQuestionMark class="text-muted-foreground" /></EmptyMedia>
                <EmptyTitle class="text-sm">This file is not on {{ repoTree.ref }}</EmptyTitle>
                <EmptyDescription class="font-mono text-xs break-all">{{ place.path }}</EmptyDescription>
              </EmptyHeader>
            </Empty>
            <CodeStack v-else :path="place.path" :files="inFolder" :repo="page" :tree="repoTree" @open-folder="openFolder" />
          </div>
        </main>
      </div>
    </template>

    <SettingsSheet v-model:open="settingsOpen" :section="settingsSection" :files="files" />
  </div>
</template>
