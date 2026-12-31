<script setup lang="ts">
import { ChevronDown, Minus, Plus } from '@lucide/vue'
import { TRACK } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { describeLines, stepRange, type LineRange } from '@pr-sift/core'
import type { DiffRow, Note } from '../../lib/types'

/** The lines a note is about. They are right nearly always, so the two ends wait behind a press. */
const { rows, side } = defineProps<{ rows: DiffRow[]; side: Note['side'] }>()
const range = defineModel<LineRange>({ required: true })
const emit = defineEmits<{ closed: [] }>()

const EDGES = [
  { edge: 'start', label: 'First line' },
  { edge: 'end', label: 'Last line' },
] as const
const STEPS = [
  { dir: -1, icon: Minus, word: 'earlier' },
  { dir: 1, icon: Plus, word: 'later' },
] as const

const after = (edge: 'start' | 'end', dir: -1 | 1) => stepRange(rows, side, range.value, edge, dir)
const stuck = (edge: 'start' | 'end', dir: -1 | 1) => after(edge, dir)[edge] === range.value[edge]

function onClosed(e: Event) {
  e.preventDefault()
  emit('closed')
}
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button size="sm" variant="outline" class="gap-1 pr-1.5 font-normal tabular-nums" title="Change the lines">
        {{ describeLines({ line: range.end, startLine: range.start }) }}
        <ChevronDown class="text-muted-foreground" />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" class="w-56 gap-1.5" aria-label="Lines of this note" @close-auto-focus="onClosed">
      <div v-for="{ edge, label } in EDGES" :key="edge" class="flex items-center justify-between gap-3 text-xs">
        <span>{{ label }}</span>
        <div role="group" :aria-label="label" class="flex w-[124px] items-center tabular-nums [--track:var(--well)]" :class="TRACK">
          <template v-for="(step, i) in STEPS" :key="step.dir">
            <output v-if="i" class="flex-1 text-center text-[13px]" aria-live="polite">{{ range[edge] }}</output>
            <Button
              variant="ghost"
              class="h-[26px] w-8 rounded-md px-0 text-muted-foreground hover:bg-raised"
              :aria-label="`${label} one ${step.word}`"
              :disabled="stuck(edge, step.dir)"
              @click="range = after(edge, step.dir)"
            >
              <component :is="step.icon" class="size-3.5" />
            </Button>
          </template>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
