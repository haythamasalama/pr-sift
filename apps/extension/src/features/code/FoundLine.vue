<script setup lang="ts">
import { computed } from 'vue'
import { excerpt, type DiffRow } from '@pr-sift/core'

/** One line of code in a list of results, with what was found in it marked. */
const {
  line,
  text,
  words,
  col,
  current = false,
  flush = false,
  change,
} = defineProps<{
  line: number
  text: string
  words: string
  /** Where in the line it is, when the words can stand in it more than once. */
  col?: number
  /** The line on screen. */
  current?: boolean
  /** No file stands over it, so it starts at the edge. */
  flush?: boolean
  /** In a diff, whether the line was added or deleted. */
  change?: DiffRow['kind']
}>()
const parts = computed(() => excerpt(text, words, col))
</script>

<template>
  <button
    type="button"
    class="flex h-6 w-full items-center gap-2.5 overflow-hidden rounded-md pr-2 text-left font-mono text-[11px] whitespace-pre"
    :class="[flush ? 'pl-2.5' : 'pl-7', current ? 'ps-chosen' : 'hover:bg-accent']"
  >
    <span
      class="min-w-[3ch] shrink-0 text-right"
      :class="change === 'add' ? 'text-add-fg' : change === 'del' ? 'text-del-fg' : 'text-muted-foreground'"
      >{{ line }}</span
    >
    <span class="truncate"
      >{{ parts.before }}<mark class="rounded-[min(var(--radius),2px)] bg-attention/30 text-inherit">{{ parts.match }}</mark
      >{{ parts.after }}</span
    >
  </button>
</template>
