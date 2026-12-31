<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { markMatches } from '@pr-sift/core'
import { highlighterReady, loadHighlighter, plainSnippet } from '../diff/highlight'

const {
  lines,
  filename,
  line = 0,
  query = '',
} = defineProps<{
  lines: string[]
  filename: string
  /** The line to scroll to and light up. */
  line?: number
  /** Words to mark in the code. */
  query?: string
}>()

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

const blocks = computed(() => {
  const words = query.trim().toLowerCase()
  const html = (i: number) => {
    const text = coloured.value?.[i] ?? plainSnippet(lines[i]!)
    return words && lines[i]!.toLowerCase().includes(words) ? markMatches(text, words) : text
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

const lit = useTemplateRef<HTMLElement>('lit')
async function goToLine() {
  if (!line) return
  await nextTick()
  lit.value?.scrollIntoView({ block: 'center' })
}
onMounted(goToLine)
watch(() => [line, lines] as const, goToLine)
</script>

<template>
  <div class="overflow-x-auto pt-0.5 pb-5 font-mono text-[length:var(--ps-code-size,12px)]" :style="{ lineHeight: LEADING }">
    <div class="relative w-max min-w-full">
      <div
        v-if="line"
        ref="lit"
        data-lit
        aria-hidden="true"
        class="absolute inset-x-0 bg-accent"
        :style="{ top: height(line - 1), height: height(1) }"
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
        <div
          data-code-block
          class="pr-4 [&_mark]:rounded-[min(var(--radius),2px)] [&_mark]:bg-attention/30 [&_mark]:text-inherit"
          v-html="b.html"
        />
      </div>
    </div>
  </div>
</template>
