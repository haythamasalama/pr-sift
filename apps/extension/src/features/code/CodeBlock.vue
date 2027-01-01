<script setup lang="ts">
import { computed } from 'vue'
import { codeText, namesInLine, wrapRanges } from '@pr-sift/core'
import { MARKED } from '@/components/controls'
import { plainSnippet } from '../diff/highlight'
import type { SideRows } from './compare'
import type { Mark } from './place'

/** Some lines of a file. Far from the screen they are bare text, which costs the browser next to nothing. */
const { lines, filename, from, count, near, named, coloured, marks, rows } = defineProps<{
  lines: string[]
  filename: string
  from: number
  count: number
  near: boolean
  /** Names of functions and classes can be pressed. */
  named: boolean
  coloured: string[] | null
  marks?: ReadonlyMap<number, Mark[]>
  /** Beside another file: what differs here, and the empty rows that keep the two level. */
  rows?: SideRows
}>()

const at = computed(() => Array.from({ length: count }, (_, i) => from + i))
/** The rows of the block as text, with the empty ones in their place. */
function join(of: (line: number) => string | number): string {
  const gaps = rows?.gaps
  const text = at.value.map((i) => (gaps?.get(i) ? '\n'.repeat(gaps.get(i)!) : '') + of(i)).join('\n')
  const end = from + count === lines.length ? gaps?.get(lines.length) : 0
  return end ? text + '\n'.repeat(end) : text
}

const numbers = computed(() => join((i) => i + 1))
const plain = computed(() => (near ? '' : join((i) => lines[i]!)))

/** Every line with its colours, and with the names in it that can be pressed. */
const written = computed(() => {
  if (!near) return []
  const file = named ? codeText(lines, filename) : null
  return at.value.map((i) => {
    const html = coloured?.[i] ?? plainSnippet(lines[i]!)
    return file
      ? wrapRanges(html, namesInLine(file, i), (n) => `<span data-symbol="${n.name}" data-at="${i + 1}:${n.from}">`, '</span>')
      : html
  })
})

const MARKS = { hit: '<mark>', now: '<mark data-now>', same: '<mark data-same>' }
const html = computed(() =>
  join((i) => {
    const line = written.value[i - from]!
    const here = marks?.get(i + 1)
    return here ? wrapRanges(line, here, (mark) => MARKS[mark.kind], '</mark>') : line
  }),
)

const CODE = [
  MARKED,
  '[&_mark[data-same]]:bg-foreground/11',
  '[&_[data-symbol]:hover]:cursor-pointer [&_[data-symbol]:hover]:underline [&_[data-symbol]:hover]:underline-offset-3',
]
</script>

<template>
  <div class="relative flex whitespace-pre">
    <slot />
    <div aria-hidden="true" class="relative w-(--numbers) shrink-0 pr-3.5 pl-3 text-right text-muted-foreground select-none">
      {{ numbers }}
    </div>
    <div v-if="near" class="relative pr-4" :class="CODE" v-html="html" />
    <div v-else class="relative pr-4">{{ plain }}</div>
  </div>
</template>
