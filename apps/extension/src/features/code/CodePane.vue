<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ArrowLeft, Columns2, FileDiff, FileQuestionMark, TextSearch, X } from '@lucide/vue'
import { findMatches, nameSpots, type PrFile } from '@pr-sift/core'
import { HEAD_ICON, PAGE_HEAD } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Popover, PopoverAnchor } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import type { Side } from '../nav/halves'
import CodeCard from './CodeCard.vue'
import CodePath from './CodePath.vue'
import CodeSkeleton from './CodeSkeleton.vue'
import CodeStack from './CodeStack.vue'
import FileTabs from './FileTabs.vue'
import FindBar from './FindBar.vue'
import UsesCard from './UsesCard.vue'
import type { SideRows } from './compare'
import type { Mark, PickedName, Place } from './place'
import { readFile, type CodeTree, type RepoRef } from './source'
import { samePath, type FileTab, type Half, type Spot } from './useFileTabs'
import { useUses, type Use } from './useUses'

/** One half of the code, or all of it: the open files, the one on screen, and where the person is in it. */
const {
  repo: page,
  half,
  open,
  listed,
  tops,
  side,
  inUse = true,
  splits = false,
  rows,
  comparing,
  dropAt,
} = defineProps<{
  repo: RepoRef
  half: Half
  /** The repository once it can be read. */
  open: CodeTree | null
  /** The files that no filter leaves out. */
  listed: readonly PrFile[]
  /** How far down each open file was left. */
  tops: Map<string, number>
  /** Where it stands while there are two. */
  side?: Side
  inUse?: boolean
  /** There is room for a second half. */
  splits?: boolean
  rows?: SideRows
  /** Whether the two files are compared. Missing where they can't be, and on the half that has no button for it. */
  comparing?: boolean
  /** A dragged tab would stand before this one. */
  dropAt?: number
}>()
const emit = defineEmits<{
  open: [place: Place, how: { replace?: boolean; keep?: boolean }]
  keep: [spot: Spot]
  close: [tab: Spot]
  grab: [event: PointerEvent, tab: FileTab]
  split: [tab: Spot, side: Side]
  /** To the other half. */
  move: [tab: Spot]
  copy: []
  join: []
  compare: []
}>()

const place = computed(() => half.place)
const byPath = computed(() => new Map(open?.files.map((file) => [file.filename, file])))
const current = computed(() => (place.value.kind === 'file' ? byPath.value.get(place.value.path) : undefined))
const inFolder = computed(() => {
  const { kind, path } = place.value
  if (kind === 'file') return []
  return path ? listed.filter((f) => f.filename.startsWith(path + '/')) : listed
})

const main = useTemplateRef<HTMLElement>('main')
const keyOf = ({ kind, path }: Spot) => `${kind}:${path}`
const leave = () => void (main.value && tops.set(keyOf(place.value), main.value.scrollTop))
let arrivals = 0
/** A file that is still open comes back where it was left, and any other one starts at its top. */
async function arrive() {
  const mine = ++arrivals
  await nextTick()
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
onMounted(() => place.value.line || void arrive())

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
/** Before another place comes on screen. */
function depart() {
  endWalk()
  leave()
  arrivals++
}

function go(next: Place, { replace = false, jump = false, keep = false } = {}) {
  depart()
  const before = place.value
  const stays = samePath(before, next)
  nudge.value++
  emit('open', next, { replace: replace || (stays && !jump), keep })
  if (!stays && !next.line) void arrive()
}

/** The browser went to another place, and took the step that the arrow offers. */
function visited(before: Place) {
  const last = trail.value.at(-1)
  if (last) trail.value = samePath(last, place.value) ? trail.value.slice(0, -1) : []
  if (!samePath(before, place.value) && !place.value.line) void arrive()
}
function reset() {
  endWalk()
  trail.value = []
}

const el = useTemplateRef<HTMLElement>('el')
function pickTab(tab: Spot) {
  // A second press on a tab that is only for a look keeps it, so a double click does too.
  if (samePath(tab, place.value)) return emit('keep', tab)
  const inRow = el.value?.querySelector('[aria-label="Open files"]')?.matches(':focus-within')
  go({ kind: tab.kind, path: tab.path })
  // Each file has its own header, so the row that held the focus is gone.
  if (inRow) void nextTick(() => el.value?.querySelector<HTMLElement>('[aria-label="Open files"] [aria-current]')?.focus())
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
  [current, () => open],
  async ([file, from]) => {
    text.value = null
    reading.value = !!file
    if (!file || !from) return
    const content = await readFile(page, from, file.filename).catch(() => null)
    if (current.value !== file || open !== from) return
    text.value = content?.kind === 'text' ? content.lines : null
    reading.value = false
  },
  { immediate: true },
)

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

const names = useUses(
  page,
  computed(() => open),
)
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
function openHit(to: Place, words: string, col = 0, keep = false) {
  if (samePath(to, place.value)) go(to)
  else jump(to, place.value, { keep })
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
  if (!samePath(to, place.value)) emit('keep', place.value)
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

const FIND_KEYS = /Mac|iP/.test(navigator.platform) ? '⌘F' : 'Ctrl+F'

const openFolder = (path: string) => go({ kind: 'folder', path })

const row = computed(() => ({
  tabs: half.tabs,
  place: place.value,
  root: page.repo,
  side,
  inUse,
  splits,
  dropAt,
}))
const onRow = {
  pick: pickTab,
  close: (tab: Spot) => emit('close', tab),
  grab: (event: PointerEvent, tab: FileTab) => emit('grab', event, tab),
  split: (tab: Spot, to: Side) => emit('split', tab, to),
  move: (tab: Spot) => emit('move', tab),
}

const isWalking = computed(() => !!(finding.value || walking.value))
defineExpose({ main, text, finding, foundAt, isWalking, go, openHit, pickTab, depart, arrive, leave, visited, reset, startFind, endWalk })
</script>

<template>
  <div ref="el" class="flex min-w-0 flex-col bg-background">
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
        :as-code="isWalking || !!rows"
        :rows="rows"
        :side="side"
        :heading="place.heading"
        @open="go"
        @open-folder="openFolder"
        @pick="pick(current.filename, $event)"
      >
        <template #start>
          <Button v-if="backTo" variant="ghost" size="icon" :class="[HEAD_ICON, '-ml-2']" :title="backTo" aria-label="Back" @click="goBack"
            ><ArrowLeft
          /></Button>
        </template>
        <template #path><FileTabs v-bind="row" v-on="onRow" /></template>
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
        <template #end
          ><Button
            v-if="side || splits"
            variant="ghost"
            size="icon"
            :class="HEAD_ICON"
            :title="side ? 'Close this side · its tabs go to the other' : 'Split right'"
            :aria-label="side ? 'Close this side' : 'Split right'"
            @click="side ? emit('join') : emit('copy')"
            ><X v-if="side" /><Columns2 v-else /></Button
        ></template>
      </CodeCard>
      <template v-else-if="place.kind === 'file'">
        <div class="sticky top-0 z-10 bg-background" :class="PAGE_HEAD">
          <FileTabs v-bind="row" v-on="onRow" /><span class="min-w-2 flex-1" /><Button
            v-if="side || splits"
            variant="ghost"
            size="icon"
            :class="HEAD_ICON"
            :title="side ? 'Close this side · its tabs go to the other' : 'Split right'"
            :aria-label="side ? 'Close this side' : 'Split right'"
            @click="side ? emit('join') : emit('copy')"
            ><X v-if="side" /><Columns2 v-else
          /></Button>
        </div>
        <Empty class="mx-auto mt-16 max-w-sm border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon"><FileQuestionMark class="text-muted-foreground" /></EmptyMedia>
            <EmptyTitle class="text-sm">This file is not on {{ open.ref }}</EmptyTitle>
            <EmptyDescription class="font-mono text-xs break-all">{{ place.path }}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </template>
      <CodeStack v-else :path="place.path" :files="inFolder" :repo="page" :tree="open" @open="go" @open-folder="openFolder" @pick="pick">
        <template #path><FileTabs v-bind="row" v-on="onRow" /></template>
        <template #end
          ><Button
            v-if="side || splits"
            variant="ghost"
            size="icon"
            :class="HEAD_ICON"
            :title="side ? 'Close this side · its tabs go to the other' : 'Split right'"
            :aria-label="side ? 'Close this side' : 'Split right'"
            @click="side ? emit('join') : emit('copy')"
            ><X v-if="side" /><Columns2 v-else /></Button
        ></template>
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
    <footer class="flex h-[34px] shrink-0 items-center gap-2 border-t pl-5 text-xs" :class="comparing === undefined ? 'pr-5' : 'pr-3'">
      <Skeleton v-if="!open" class="h-2.5 w-48" />
      <CodePath v-else :path="place.path" :root="page.repo" @open="openFolder" />
      <span v-if="open && (place.kind === 'folder' || text)" class="shrink-0 text-muted-foreground tabular-nums">{{ size }}</span>
      <Skeleton v-else-if="reading" class="h-2.5 w-12 shrink-0" />
      <template v-if="comparing !== undefined">
        <span v-if="rows && !rows.changed.length && !rows.gaps.size" class="ml-auto shrink-0 text-muted-foreground">No differences</span>
        <Button
          variant="ghost"
          size="xs"
          class="h-6 shrink-0 gap-1.5 rounded-md px-2 font-normal"
          :class="[comparing ? 'ps-chosen' : 'text-muted-foreground', rows && !rows.changed.length && !rows.gaps.size ? '' : 'ml-auto']"
          :aria-pressed="comparing"
          @click="emit('compare')"
          ><FileDiff />Show differences</Button
        >
      </template>
    </footer>
  </div>
</template>
