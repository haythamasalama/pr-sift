<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { MessageSquarePlus } from '@lucide/vue'
import { useNotesContext } from '../notes/useNotes'
import {
  anchorOf,
  buildSplitRows,
  changedWords,
  expandPatch,
  lineText,
  parsePatch,
  revealMore,
  wrapRanges,
  type Reveal,
} from '@pr-sift/core'
import { MARKED } from '@/components/controls'
import { lineKey, useFound, type FileMatch } from './found'
import { highlightRows, plainSnippet } from './highlight'
import { whenIdle } from '../../lib/idle'
import type { DiffMode, DiffRow, Note } from '../../lib/types'
import AddNoteButton from '../notes/AddNoteButton.vue'
import NoteBox from '../notes/NoteBox.vue'
import NoteEditor from '../notes/NoteEditor.vue'
import GithubThread from '../review/GithubThread.vue'
import type { Thread } from '../review/conversation'
import ExpandControl from './ExpandControl.vue'
import { useFileContext } from './fileContext'
import { Button } from '@/components/ui/button'

const {
  filename,
  patch,
  mode,
  expandable = false,
} = defineProps<{ filename: string; patch: string; mode: DiffMode; expandable?: boolean }>()
const ctx = useNotesContext()
const fileContext = useFileContext()

const LIMIT = 500
const parsed = computed(() => parsePatch(patch))
const lines = shallowRef<string[] | null>(null)
const reveal = shallowRef<Record<number, Reveal>>({})
const loadingLines = shallowRef(false)
const linesFailed = shallowRef(false)
watch(
  () => [patch, filename],
  () => {
    lines.value = null
    reveal.value = {}
    linesFailed.value = false
  },
)
const expanded = computed(() =>
  expandable && fileContext && !linesFailed.value
    ? expandPatch(parsed.value, lines.value, reveal.value)
    : { rows: parsed.value, controls: new Map() },
)
const rows = computed(() => expanded.value.rows)
const controls = computed(() => expanded.value.controls)

async function expand(gap: number, direction: 'up' | 'down' | 'all') {
  if (!fileContext) return
  if (!lines.value) {
    loadingLines.value = true
    try {
      lines.value = await fileContext.loadLines(filename)
    } catch {
      linesFailed.value = true
      return
    } finally {
      loadingLines.value = false
    }
  }
  const control = [...controls.value.values()].find((c) => c.gap === gap)
  if (control) reveal.value = { ...reveal.value, [gap]: revealMore(reveal.value[gap], control, direction) }
}
const hasOld = computed(() => rows.value.some((row) => row.oldNo !== ''))
const hasNew = computed(() => rows.value.some((row) => row.newNo !== ''))
const unifiedColumns = computed(() => 3 + Number(hasOld.value) + Number(hasNew.value))
const splitRows = computed(() => buildSplitRows(rows.value))
const highlighted = shallowRef<Map<number, string>>(new Map())
let cancelIdle: (() => void) | null = null

let highlightRun = 0

function scheduleHighlight() {
  cancelIdle?.()
  const run = ++highlightRun
  cancelIdle = whenIdle(() => {
    void highlightRows(rows.value, filename)
      .then((result) => {
        if (run === highlightRun) highlighted.value = result
      })
      .catch(() => undefined)
  })
}

watch(rows, scheduleHighlight, { immediate: true })
onBeforeUnmount(() => {
  cancelIdle?.()
  highlightRun++
})
const showAll = shallowRef(false)
const total = computed(() => (mode === 'split' ? splitRows.value.length : rows.value.length))
const visibleRows = computed(() => (showAll.value ? rows.value : rows.value.slice(0, LIMIT)))
const visibleSplit = computed(() => (showAll.value ? splitRows.value : splitRows.value.slice(0, LIMIT)))

const rowAt = computed(() => {
  const index = new Map<string, number>()
  rows.value.forEach((r, i) => {
    const a = anchorOf(r)
    if (a) index.set(`${a.side}:${a.line}`, i)
  })
  return index
})

const found = useFound()
const matches = computed(() => found?.matches.value.get(filename))
const now = computed(() => (found?.now.value?.path === filename ? found.now.value : null))
// What was found can stand below the first lines of a long file.
watch(
  now,
  (match) => {
    if (match && (rowAt.value.get(lineKey(match)) ?? 0) >= LIMIT) showAll.value = true
  },
  { immediate: true },
)
const isNow = (match: FileMatch) => match.row === now.value?.row && match.col === now.value.col

const changes = computed(() => changedWords(rows.value))

/** A line as HTML: in its colours, with the words that changed and what was found in it marked. Undefined while it is only text. */
function codeOf(index: number): string | undefined {
  const row = rows.value[index]!
  const changed = changes.value.get(index)
  let colored = highlighted.value.get(index)
  if (changed) colored = wrapRanges(colored ?? plainSnippet(row.text), changed, () => `<span data-word="${row.kind}">`, '</span>')
  const anchor = matches.value && anchorOf(row)
  const here = anchor && matches.value!.get(lineKey(anchor))
  if (!here) return colored
  const ranges = here.map((match) => ({ from: match.col, to: match.col + found!.length.value, now: isNow(match) }))
  return wrapRanges(colored ?? plainSnippet(row.text), ranges, (range) => (range.now ? '<mark data-now>' : '<mark>'), '</mark>')
}

const notesByRow = computed(() => {
  const map = new Map<number, Note[]>()
  for (const n of ctx.notes.value) {
    if (n.file !== filename || (n.resolved && !ctx.showResolved.value)) continue
    const i = rowAt.value.get(`${n.side}:${n.line}`)
    if (i !== undefined) map.set(i, [...(map.get(i) ?? []), n])
  }
  return map
})

/** The rows that a note on screen is about. Their numbers are marked. */
const notedRows = computed(() => {
  const rowsOf = new Set<number>()
  for (const [last, list] of notesByRow.value)
    for (const n of list) {
      let first = last
      for (let line = n.startLine ?? n.line; line < n.line; line++) {
        const i = rowAt.value.get(`${n.side}:${line}`)
        if (i === undefined) continue
        first = i
        break
      }
      for (let i = first; i <= last; i++) rowsOf.add(i)
    }
  return rowsOf
})
/** Side by side, only the half that the note is about. */
const notedOn = (index: number | null, side: Note['side']) => {
  if (index === null || !notedRows.value.has(index)) return false
  const a = anchorOf(rows.value[index]!)
  return !a || a.side === side || rows.value[index]!.kind === 'ctx'
}
const pointed = shallowRef<Span | null>(null)
const point = (n: Note, on: boolean) => (pointed.value = on ? { side: n.side, start: n.startLine ?? n.line, end: n.line } : null)

const threadsByRow = computed(() => {
  const map = new Map<number, Thread[]>()
  for (const t of fileContext?.threads?.value.get(filename) ?? []) {
    const i = rowAt.value.get(`${t.side}:${t.line}`)
    if (i !== undefined) map.set(i, [...(map.get(i) ?? []), t])
  }
  return map
})

const threadsFor = (...indexes: (number | null)[]) =>
  [...new Set(indexes)].filter((i): i is number => i !== null).flatMap((i) => threadsByRow.value.get(i) ?? [])

const notesFor = (...indexes: (number | null)[]) =>
  [...new Set(indexes)].filter((i): i is number => i !== null).flatMap((i) => notesByRow.value.get(i) ?? [])

interface Span {
  side: Note['side']
  start: number
  end: number
}

const draft = shallowRef<(Span & { quote: string }) | null>(null)
/** What is typed so far. Pressing + on another line takes the note there with its words. */
const words = shallowRef('')
const draftAt = computed(() => (draft.value ? rowAt.value.get(`${draft.value.side}:${draft.value.end}`) : undefined))
const active = shallowRef<Span | null>(null)
const drag = shallowRef<{ from: number } | null>(null)
const floating = shallowRef<{ x: number; y: number; from: number; to: number; quote: string } | null>(null)
const root = useTemplateRef<HTMLElement>('root')
const viewport = shallowRef('100%')
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  if (!root.value || typeof ResizeObserver === 'undefined') return
  resizeObserver = new ResizeObserver(() => (viewport.value = `${root.value?.clientWidth ?? 0}px`))
  resizeObserver.observe(root.value)
})
onBeforeUnmount(() => resizeObserver?.disconnect())

const draftHere = (...indexes: (number | null)[]) => draftAt.value !== undefined && indexes.includes(draftAt.value)

function spanOf(from: number, to: number): Span | null {
  const a = anchorOf(rows.value[from]!)
  if (!a) return null
  const b = anchorOf(rows.value[to]!)
  const other = b && b.side === a.side ? b.line : a.line
  return { side: a.side, start: Math.min(a.line, other), end: Math.max(a.line, other) }
}

function openRange(from: number, to: number, quote: string) {
  const span = spanOf(from, to)
  if (!span) return
  if (!rowAt.value.has(`${span.side}:${span.end}`)) return
  draft.value = { ...span, quote }
  active.value = span
  floating.value = null
}

function closeDraft() {
  draft.value = null
  words.value = ''
  active.value = null
}

function startDrag(index: number) {
  if (!anchorOf(rows.value[index]!)) return
  drag.value = { from: index }
  active.value = spanOf(index, index)
  floating.value = null
  let last = index
  const over = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-i]')
    if (!el || !root.value?.contains(el)) return
    const i = Number(el.dataset.i)
    const span = spanOf(index, i)
    if (span && span.side === active.value?.side) {
      last = i
      active.value = span
    }
  }
  const finish = () => {
    root.value?.removeEventListener('mouseover', over)
    drag.value = null
    openRange(index, last, '')
  }
  root.value?.addEventListener('mouseover', over)
  document.addEventListener('mouseup', finish, { once: true })
}

async function saveDraft(text: string) {
  const d = draft.value
  if (!d) return
  await ctx.add({
    file: filename,
    side: d.side,
    line: d.end,
    ...(d.start < d.end ? { startLine: d.start } : {}),
    lineText: lineText(rows.value, d.side, d.end),
    quote: d.quote,
    text,
  })
  closeDraft()
}

function draftAnchor() {
  const d = draft.value
  return d ? { file: filename, side: d.side, line: d.end, ...(d.start < d.end ? { startLine: d.start } : {}) } : null
}

function onMouseUp() {
  const container = root.value?.getRootNode() as (ShadowRoot & { getSelection?: () => Selection | null }) | undefined
  const sel = container?.getSelection?.() ?? window.getSelection()
  const quote = sel?.toString().trim()
  if (!sel || !quote || !sel.rangeCount) return
  const range = sel.getRangeAt(0)
  const rowOf = (node: Node) => {
    const el = node instanceof Element ? node : node.parentElement
    const anchored = el?.closest<HTMLElement>('[data-i]')
    return anchored && root.value?.contains(anchored) ? Number(anchored.dataset.i) : null
  }
  const from = rowOf(range.startContainer)
  if (from === null || !anchorOf(rows.value[from]!)) return
  const to = rowOf(range.endContainer) ?? from
  const rect = range.getBoundingClientRect()
  floating.value = { x: rect.left, y: rect.bottom + 6, from, to, quote: quote.slice(0, 300) }
}

const isActive = (index: number | null) => {
  const span = active.value ?? pointed.value
  const a = span && index !== null ? anchorOf(rows.value[index]!) : null
  return !!span && !!a && a.side === span.side && a.line >= span.start && a.line <= span.end
}
const lit = 'diff-selected'

const rowClass: Record<DiffRow['kind'], string> = {
  add: 'bg-add-bg',
  del: 'bg-del-bg',
  ctx: '',
  hunk: 'bg-hunk text-muted-foreground',
  note: 'text-muted-foreground italic',
}
const sign = { add: '+', del: '−', ctx: '', hunk: '', note: '' }

function cellClass(index: number | null, side: 'left' | 'right') {
  if (index === null) return 'bg-muted'
  const kind = rows.value[index]!.kind
  const base = side === 'left' && kind === 'del' ? 'bg-del-bg' : side === 'right' && kind === 'add' ? 'bg-add-bg' : ''
  return isActive(index) ? `${base} ${lit}` : base
}
</script>

<template>
  <div ref="root" class="overflow-x-auto" @mouseup="onMouseUp" @mousedown="floating = null">
    <table
      v-if="mode === 'unified'"
      class="w-full border-collapse font-mono text-[length:var(--ps-code-size,12px)] leading-[1.75]"
      :class="MARKED"
    >
      <tbody>
        <template v-for="(row, i) in visibleRows" :key="i">
          <tr v-if="row.kind === 'hunk'" :class="rowClass.hunk">
            <td :colspan="unifiedColumns - 1" class="px-1 select-none">
              <ExpandControl
                v-if="controls.get(i)"
                :control="controls.get(i)!"
                :busy="loadingLines"
                @expand="expand(controls.get(i)!.gap, $event)"
              />
            </td>
            <td class="pr-3 align-top whitespace-pre-wrap wrap-anywhere">{{ row.text }}</td>
          </tr>
          <tr v-else :data-i="i" class="group" :class="[rowClass[row.kind], isActive(i) ? lit : '']">
            <td class="w-5 pr-0 pl-1 text-center align-top select-none" :data-noted="notedRows.has(i) || undefined">
              <AddNoteButton v-if="anchorOf(row)" class="invisible group-hover:visible" @drag="startDrag(i)" @open="openRange(i, i, '')" />
            </td>
            <td
              v-if="hasOld"
              data-line
              :data-noted="notedRows.has(i) || undefined"
              class="w-px min-w-8 px-1.5 text-right align-top text-muted-foreground select-none"
            >
              {{ row.oldNo }}
            </td>
            <td
              v-if="hasNew"
              data-line
              :data-noted="notedRows.has(i) || undefined"
              class="w-px min-w-8 px-1.5 text-right align-top text-muted-foreground select-none"
            >
              {{ row.newNo }}
            </td>
            <td class="w-4 text-center align-top select-none" :class="row.kind === 'add' ? 'text-add-fg' : 'text-del-fg'">
              {{ sign[row.kind] }}
            </td>
            <td v-if="codeOf(i) !== undefined" class="pr-3 align-top whitespace-pre-wrap wrap-anywhere" v-html="codeOf(i)" />
            <td v-else class="pr-3 align-top whitespace-pre-wrap wrap-anywhere">{{ row.text }}</td>
          </tr>
          <tr v-for="t in threadsFor(i)" :key="`thread-${t.id}`">
            <td :colspan="unifiedColumns" class="p-0">
              <div class="sticky left-0" :style="{ width: viewport }">
                <GithubThread :thread="t" />
              </div>
            </td>
          </tr>
          <tr v-for="n in notesFor(i)" :key="n.id">
            <td :colspan="unifiedColumns" class="p-0">
              <div class="sticky left-0" :style="{ width: viewport }">
                <NoteBox :note="n" :rows="rows" @range="active = $event ? { side: n.side, ...$event } : null" @point="point(n, $event)" />
              </div>
            </td>
          </tr>
          <tr v-if="draftHere(i) && draft">
            <td :colspan="unifiedColumns" class="p-0">
              <div class="sticky left-0" :style="{ width: viewport }">
                <NoteEditor
                  v-model:text="words"
                  :file="filename"
                  :quote="draft.quote"
                  :range="{ start: draft.start, end: draft.end }"
                  @save="saveDraft"
                  @cancel="closeDraft"
                  @open-github="draftAnchor() && ctx.openOnGithub(draftAnchor()!)"
                />
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>

    <table
      v-else
      class="w-full table-fixed border-collapse font-mono text-[length:var(--ps-code-size,12px)] leading-[1.75]"
      :class="MARKED"
    >
      <colgroup>
        <col class="w-12" />
        <col />
        <col class="w-12" />
        <col />
      </colgroup>
      <tbody>
        <template v-for="(row, i) in visibleSplit" :key="i">
          <tr v-if="row.full !== null && rows[row.full]!.kind === 'hunk'" :class="rowClass.hunk">
            <td class="px-1 select-none">
              <ExpandControl
                v-if="controls.get(row.full)"
                :control="controls.get(row.full)!"
                :busy="loadingLines"
                @expand="expand(controls.get(row.full)!.gap, $event)"
              />
            </td>
            <td colspan="3" class="px-2 whitespace-pre-wrap">{{ rows[row.full]!.text }}</td>
          </tr>
          <tr v-else-if="row.full !== null" :class="rowClass[rows[row.full]!.kind]">
            <td colspan="4" class="px-3 whitespace-pre-wrap">{{ rows[row.full]!.text }}</td>
          </tr>
          <tr v-else>
            <td
              :data-i="row.left ?? undefined"
              data-line="left"
              :data-noted="notedOn(row.left, 'old') || undefined"
              class="group/l relative px-2 text-right align-top text-muted-foreground select-none"
              :class="cellClass(row.left, 'left')"
            >
              <span :class="row.left !== null ? 'group-hover/l:invisible' : ''">{{ row.left !== null ? rows[row.left]!.oldNo : '' }}</span>
              <AddNoteButton
                v-if="row.left !== null"
                class="invisible absolute top-[calc((var(--ps-code-size,12px)*1.75-16px)/2)] right-1 group-hover/l:visible"
                @drag="startDrag(row.left)"
                @open="openRange(row.left!, row.left!, '')"
              />
            </td>
            <td
              :data-i="row.left ?? undefined"
              class="border-r border-border pr-2 pl-1 align-top whitespace-pre-wrap break-all"
              :class="cellClass(row.left, 'left')"
            >
              <span v-if="row.left !== null" class="mr-1 text-del-fg select-none">{{
                rows[row.left]!.kind === 'del' ? '−' : ''
              }}</span><span v-if="row.left !== null && codeOf(row.left) !== undefined" v-html="codeOf(row.left)" /><template v-else>{{
                row.left !== null ? rows[row.left]!.text : ''
              }}</template>
            </td>
            <td
              :data-i="row.right ?? undefined"
              data-line="right"
              :data-noted="notedOn(row.right, 'new') || undefined"
              class="group/r relative px-2 text-right align-top text-muted-foreground select-none"
              :class="cellClass(row.right, 'right')"
            >
              <span :class="row.right !== null ? 'group-hover/r:invisible' : ''">{{
                row.right !== null ? rows[row.right]!.newNo : ''
              }}</span>
              <AddNoteButton
                v-if="row.right !== null"
                class="invisible absolute top-[calc((var(--ps-code-size,12px)*1.75-16px)/2)] right-1 group-hover/r:visible"
                @drag="startDrag(row.right)"
                @open="openRange(row.right!, row.right!, '')"
              />
            </td>
            <td
              :data-i="row.right ?? undefined"
              class="pr-2 pl-1 align-top whitespace-pre-wrap break-all"
              :class="cellClass(row.right, 'right')"
            >
              <span v-if="row.right !== null" class="mr-1 text-add-fg select-none">{{
                rows[row.right]!.kind === 'add' ? '+' : ''
              }}</span><span v-if="row.right !== null && codeOf(row.right) !== undefined" v-html="codeOf(row.right)" /><template v-else>{{
                row.right !== null ? rows[row.right]!.text : ''
              }}</template>
            </td>
          </tr>
          <tr v-for="t in threadsFor(row.left, row.right)" :key="`thread-${t.id}`">
            <td colspan="4" class="p-0">
              <div class="sticky left-0" :style="{ width: viewport }">
                <GithubThread :thread="t" />
              </div>
            </td>
          </tr>
          <tr v-for="n in notesFor(row.left, row.right)" :key="n.id">
            <td colspan="4" class="p-0">
              <div class="sticky left-0" :style="{ width: viewport }">
                <NoteBox :note="n" :rows="rows" @range="active = $event ? { side: n.side, ...$event } : null" @point="point(n, $event)" />
              </div>
            </td>
          </tr>
          <tr v-if="draftHere(row.left, row.right) && draft">
            <td colspan="4" class="p-0">
              <div class="sticky left-0" :style="{ width: viewport }">
                <NoteEditor
                  v-model:text="words"
                  :file="filename"
                  :quote="draft.quote"
                  :range="{ start: draft.start, end: draft.end }"
                  @save="saveDraft"
                  @cancel="closeDraft"
                  @open-github="draftAnchor() && ctx.openOnGithub(draftAnchor()!)"
                />
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>

    <div v-if="!showAll && total > LIMIT" class="border-t border-border p-2 text-center">
      <Button size="sm" variant="outline" @click="showAll = true">Show all {{ total }} lines</Button>
    </div>

    <Button
      v-if="floating"
      size="sm"
      class="fixed z-[60] shadow-lg"
      :style="{ left: floating.x + 'px', top: floating.y + 'px' }"
      @mousedown.stop.prevent
      @click="openRange(floating.from, floating.to, floating.quote)"
    >
      <MessageSquarePlus /> Add note
    </Button>
  </div>
</template>
