<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { highlighterReady, loadHighlighter } from '../diff/highlight'
import CodeBlock from './CodeBlock.vue'
import { colours, knownColours } from './colours'
import type { SideRows } from './compare'
import type { Mark, PickedName } from './place'

const {
  lines,
  filename,
  line = 0,
  focus = 0,
  nudge = 0,
  marks,
  rows,
  side = 'left',
} = defineProps<{
  lines: string[]
  filename: string
  /** The line to light up. */
  line?: number
  /** The line to have on screen, when that is another one than `line`. */
  focus?: number
  /** Goes up when someone asks for the same line again. */
  nudge?: number
  /** What to mark in the code, by line. */
  marks?: ReadonlyMap<number, Mark[]>
  /** Set while the file is compared with the one beside it. */
  rows?: SideRows
  /** Where it stands then. */
  side?: 'left' | 'right'
}>()
const emit = defineEmits<{ pick: [name: PickedName] }>()

// Colours take a while on huge files and add little there.
const MAX_LINES = 8000
const MAX_CHARS = 400_000
// Above this the code shows first, and its colours a moment later.
const MANY_LINES = 1500
// Lines are drawn in blocks, so the browser can skip the ones that are off screen.
const BLOCK = 100

/** Lets the browser draw what is there first. */
const afterPaint = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)))
let gone = false
const coloured = shallowRef<string[] | null>(null)

watch(
  () => [lines, filename] as const,
  async ([wanted]) => {
    coloured.value = knownColours(wanted)
    if (coloured.value || wanted.length > MAX_LINES || wanted.reduce((sum, text) => sum + text.length, 0) > MAX_CHARS) return
    const ready = highlighterReady()
    if (ready && wanted.length <= MANY_LINES) return void (coloured.value = colours(ready, wanted, filename))
    const highlighter = ready ?? (await loadHighlighter().catch(() => null))
    if (wanted.length > MANY_LINES) await afterPaint()
    if (highlighter && !gone && lines === wanted) coloured.value = colours(highlighter, wanted, filename)
  },
  { immediate: true },
)
onBeforeUnmount(() => (gone = true))

/** Rows of a stretch of lines, with the empty ones before each. */
const gapsBefore = (from: number, to: number) => {
  let sum = 0
  for (let i = from; i < to; i++) sum += rows?.gaps.get(i) ?? 0
  return sum
}
const blocks = computed(() => {
  let top = 0
  return Array.from({ length: Math.ceil(lines.length / BLOCK) }, (_, b) => {
    const from = b * BLOCK
    const count = Math.min(BLOCK, lines.length - from)
    const isLast = from + count === lines.length
    const height = count + gapsBefore(from, isLast ? lines.length + 1 : from + count)
    const block = { from, count, top, height }
    top += height
    return block
  })
})
/** How many rows stand over a line, which is counted from 1. */
function rowOf(line: number): number {
  const block = blocks.value[Math.floor((line - 1) / BLOCK)]
  return block ? block.top + line - 1 - block.from + gapsBefore(block.from, line) : line - 1
}

/** The ground of what differs, by block: the lines only this file has, and the room left for the other's. */
const bands = computed(() => {
  const all = new Map<number, { top: number; count: number; gap: boolean }[]>()
  if (!rows) return all
  const add = (line: number, band: { top: number; count: number; gap: boolean }) => {
    const block = blocks.value[Math.min(blocks.value.length - 1, Math.floor(line / BLOCK))]
    if (block) all.set(block.from, [...(all.get(block.from) ?? []), { ...band, top: band.top - block.top }])
  }
  for (const { from, to } of rows.changed)
    for (let at = from; at < to;) {
      const end = Math.min(to, (Math.floor(at / BLOCK) + 1) * BLOCK)
      add(at, { top: rowOf(at + 1), count: end - at, gap: false })
      at = end
    }
  for (const [line, count] of rows.gaps) {
    const below = line < lines.length ? rowOf(line + 1) : blocks.value.reduce((sum, b) => sum + b.height, 0)
    add(line, { top: below - count, count, gap: true })
  }
  return all
})

// Room between the lines, since this is for reading and not for comparing.
const LEADING = 1.75
const height = (count: number) => `calc(${count} * ${LEADING} * var(--ps-code-size, 12px))`
const numberWidth = computed(() => `max(60px, calc(${String(lines.length).length}ch + 2rem))`)

const el = useTemplateRef<HTMLElement>('el')
const goalLine = computed(() => focus || line)

/** The blocks that were near the screen. The others stay bare text until they are. */
const met = shallowRef<ReadonlySet<number>>(new Set([0, BLOCK]))
const isNear = (from: number) => met.value.has(from) || (goalLine.value > from && goalLine.value <= from + BLOCK)
let observer: IntersectionObserver | undefined
const boxes = useTemplateRef<HTMLElement[]>('boxes')
function observe() {
  observer?.disconnect()
  // Two blocks are always drawn, and most files have no more.
  if (lines.length <= 2 * BLOCK) return
  observer = new IntersectionObserver(
    (entries) => {
      const near = entries.filter((entry) => entry.isIntersecting).map((entry) => Number((entry.target as HTMLElement).dataset.from))
      if (near.some((from) => !met.value.has(from))) met.value = new Set([...met.value, ...near])
    },
    { root: el.value?.closest('main'), rootMargin: '1200px 0px' },
  )
  for (const box of boxes.value ?? []) observer.observe(box)
}
onMounted(observe)
watch(
  () => lines,
  () => {
    met.value = new Set([0, BLOCK])
    void nextTick(observe)
  },
)
onBeforeUnmount(() => observer?.disconnect())

const goal = useTemplateRef<HTMLElement>('goal')
// The header covers the top of the pane, and a line at the very edge is hard to read.
const EDGE = 90
async function goToLine() {
  if (!goalLine.value) return
  await nextTick()
  const at = goal.value?.getBoundingClientRect()
  const pane = goal.value?.closest('main')?.getBoundingClientRect()
  if (!at || !pane || at.top < pane.top + EDGE || at.bottom > pane.bottom - EDGE) goal.value?.scrollIntoView({ block: 'center' })
  // A match far to the right of a long line.
  el.value?.querySelector('mark[data-now]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
onMounted(goToLine)
watch(() => [goalLine.value, lines, nudge] as const, goToLine)

const GAP = 'bg-[repeating-linear-gradient(135deg,transparent_0_4px,color-mix(in_srgb,var(--foreground)_6%,transparent)_4px_5px)]'

const selected = () => {
  const root = el.value?.getRootNode() as (ShadowRoot & { getSelection?: () => Selection | null }) | undefined
  return !!(root?.getSelection?.() ?? window.getSelection())?.toString()
}
function onClick(event: MouseEvent) {
  const name = (event.target as Element).closest<HTMLElement>('[data-symbol]')
  // The second click of a double click selects the word, and a drag selects code.
  if (!name || event.detail > 1 || selected()) return
  const [at, col] = name.dataset.at!.split(':').map(Number)
  emit('pick', { name: name.dataset.symbol!, line: at!, col: col!, direct: event.metaKey || event.ctrlKey })
}
</script>

<template>
  <div ref="el" class="overflow-x-auto pt-0.5 pb-5 font-mono text-[length:var(--ps-code-size,12px)]" :style="{ lineHeight: LEADING }">
    <div class="relative w-max min-w-full" :style="{ '--numbers': numberWidth }" @click="onClick">
      <div
        v-if="line"
        data-lit
        aria-hidden="true"
        class="absolute inset-x-0 bg-accent"
        :style="{ top: height(rowOf(line)), height: height(1) }"
      />
      <div
        v-if="goalLine"
        ref="goal"
        aria-hidden="true"
        class="pointer-events-none absolute left-0 w-px"
        :style="{ top: height(rowOf(goalLine)), height: height(1) }"
      />
      <div
        v-for="b in blocks"
        :key="b.from"
        ref="boxes"
        :data-from="b.from"
        :style="{ contentVisibility: 'auto', containIntrinsicSize: `auto 0px auto ${height(b.height)}`, height: height(b.height) }"
      >
        <CodeBlock
          :lines="lines"
          :filename="filename"
          :from="b.from"
          :count="b.count"
          :near="isNear(b.from)"
          :named="lines.length <= MAX_LINES"
          :coloured="coloured"
          :marks="marks"
          :rows="rows"
        >
          <div
            v-for="band in bands.get(b.from)"
            :key="band.top"
            aria-hidden="true"
            :data-band="band.gap ? 'gap' : 'changed'"
            class="absolute inset-x-0"
            :class="band.gap ? GAP : side === 'right' ? 'bg-add-bg' : 'bg-del-bg'"
            :style="{ top: height(band.top), height: height(band.count) }"
          />
        </CodeBlock>
      </div>
    </div>
  </div>
</template>
