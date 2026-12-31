<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { codeText, namesInLine, wrapRanges } from '@pr-sift/core'
import { highlighterReady, loadHighlighter, plainSnippet } from '../diff/highlight'
import type { Mark, PickedName } from './place'

const {
  lines,
  filename,
  line = 0,
  focus = 0,
  nudge = 0,
  marks,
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
}>()
const emit = defineEmits<{ pick: [name: PickedName] }>()

// Colours take a while on huge files and add little there.
const MAX_LINES = 8000
const MAX_CHARS = 400_000
// Lines are drawn in blocks, so the browser can skip the ones that are off screen.
const BLOCK = 100

const coloured = shallowRef<string[] | null>(null)

const colour = (highlighter: NonNullable<ReturnType<typeof highlighterReady>>, code: string) => {
  const html = highlighter.highlightSnippet(code, filename).split('\n')
  return html.length === lines.length ? html : null
}

watch(
  () => [lines, filename] as const,
  async ([wanted]) => {
    coloured.value = null
    const code = wanted.join('\n')
    if (wanted.length > MAX_LINES || code.length > MAX_CHARS) return
    const ready = highlighterReady()
    if (ready) return void (coloured.value = colour(ready, code))
    const highlighter = await loadHighlighter().catch(() => null)
    if (highlighter && lines === wanted) coloured.value = colour(highlighter, code)
  },
  { immediate: true },
)

/** Every line with its colours, and with the names in it that can be pressed. */
const written = computed(() => {
  const file = lines.length > MAX_LINES ? null : codeText(lines, filename)
  return lines.map((text, i) => {
    const html = coloured.value?.[i] ?? plainSnippet(text)
    return file
      ? wrapRanges(html, namesInLine(file, i), (n) => `<span data-symbol="${n.name}" data-at="${i + 1}:${n.from}">`, '</span>')
      : html
  })
})

const MARKS = { hit: '<mark>', now: '<mark data-now>', same: '<mark data-same>' }

const blocks = computed(() => {
  const html = (i: number) => {
    const here = marks?.get(i + 1)
    return here ? wrapRanges(written.value[i]!, here, (mark) => MARKS[mark.kind], '</mark>') : written.value[i]!
  }
  return Array.from({ length: Math.ceil(lines.length / BLOCK) }, (_, b) => {
    const from = b * BLOCK
    const count = Math.min(BLOCK, lines.length - from)
    const at = Array.from({ length: count }, (_, i) => from + i)
    return { from, count, numbers: at.map((i) => i + 1).join('\n'), html: at.map(html).join('\n') }
  })
})

// Room between the lines, since this is for reading and not for comparing.
const LEADING = 1.75
const height = (count: number) => `calc(${count} * ${LEADING} * var(--ps-code-size, 12px))`
const numberWidth = computed(() => `max(60px, calc(${String(lines.length).length}ch + 2rem))`)

const el = useTemplateRef<HTMLElement>('el')
const goalLine = computed(() => focus || line)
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

const CODE = [
  '[&_mark]:rounded-[min(var(--radius),2px)] [&_mark]:bg-attention/30 [&_mark]:text-inherit',
  '[&_mark[data-now]]:bg-attention/42 [&_mark[data-now]]:shadow-[0_0_0_1.5px_var(--attention)]',
  '[&_mark[data-same]]:bg-foreground/11',
  '[&_[data-symbol]:hover]:cursor-pointer [&_[data-symbol]:hover]:underline [&_[data-symbol]:hover]:underline-offset-3',
]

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
    <div class="relative w-max min-w-full">
      <div
        v-if="line"
        data-lit
        aria-hidden="true"
        class="absolute inset-x-0 bg-accent"
        :style="{ top: height(line - 1), height: height(1) }"
      />
      <div
        v-if="goalLine"
        ref="goal"
        aria-hidden="true"
        class="pointer-events-none absolute left-0 w-px"
        :style="{ top: height(goalLine - 1), height: height(1) }"
      />
      <div
        v-for="b in blocks"
        :key="b.from"
        class="relative flex whitespace-pre"
        :style="{ contentVisibility: 'auto', containIntrinsicSize: `auto 0px auto ${height(b.count)}` }"
      >
        <div
          aria-hidden="true"
          class="shrink-0 pr-3.5 pl-3 text-right text-muted-foreground select-none"
          :style="{ width: numberWidth, height: height(b.count) }"
        >
          {{ b.numbers }}
        </div>
        <div class="pr-4" :class="CODE" @click="onClick" v-html="b.html" />
      </div>
    </div>
  </div>
</template>
