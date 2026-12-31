<script setup lang="ts">
import { computed } from 'vue'
import { EyeOff, Folder, MessageSquareText, X } from '@lucide/vue'
import { FOLDER_CHIP, NOTES_CHIP } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { CHIP, CHIP_HIDDEN, CHIP_ON } from '@/components/controls'
import CountBadge from '@/components/CountBadge.vue'
import { isHideGesture } from '@/lib/hideGesture'
import type { ExtChip } from '../../lib/types'
import FileStatusIcon from '../diff/FileStatusIcon.vue'
import { UPDATED_CHIP } from './useFileFilter'

/** A file type, a kind of change or a folder. A click shows only it, and a shift-click or a right-click always hides it. */
const { chip } = defineProps<{
  chip: ExtChip
  /** The first step of a new user that points at this chip. */
  guide?: string
}>()
const emit = defineEmits<{ toggle: [hide: boolean]; remove: [] }>()

const isType = computed(() => !chip.ext.includes(':'))
const isStatus = computed(() => chip.ext.startsWith('status:'))
/** The icon of a kind of change says it, so its name is in the tooltip. */
const named = computed(() => !isStatus.value || chip.state === 'exclude')
/** A kind of change keeps the colour of its icon when it is chosen. The rest are ink. */
const HUES: Record<string, string> = {
  'status:added': '[--hue:var(--add-fg)]',
  'status:modified': '[--hue:var(--attention)]',
  'status:removed': '[--hue:var(--del-fg)]',
  [UPDATED_CHIP]: '[--hue:var(--attention)]',
}
const look = computed(() => {
  if (chip.state === 'include') return [CHIP_ON, HUES[chip.ext]]
  return chip.state === 'exclude' ? CHIP_HIDDEN : ''
})
const title = computed(() => {
  if (chip.ext === NOTES_CHIP) return chip.state ? 'Showing only files with your notes. Click to undo' : 'Show only files with your notes'
  if (chip.ext === UPDATED_CHIP && !chip.state) return 'Changed since you viewed them, or new. Click to show only these'
  const [kind, it] = isStatus.value
    ? [`${chip.label} files`, 'them']
    : [chip.ext.startsWith(FOLDER_CHIP) ? 'this folder' : 'this type', 'it']
  return chip.state === 'include'
    ? `Showing only ${kind}. Click to undo`
    : chip.state === 'exclude'
      ? 'Always hidden. Click to show again'
      : `Click to show only ${kind}. Shift-click or right-click to always hide ${it}`
})
</script>

<template>
  <span class="inline-flex items-center">
    <Button
      size="xs"
      variant="outline"
      :aria-pressed="chip.state === 'include'"
      :title="title"
      :class="[CHIP, isType ? 'font-mono' : '', look]"
      :data-guide="guide"
      @click="(e: MouseEvent) => emit('toggle', isHideGesture(e))"
      @contextmenu.prevent="emit('toggle', true)"
    >
      <EyeOff v-if="chip.state === 'exclude'" class="size-3" aria-hidden="true" />
      <template v-else-if="!isType">
        <span v-if="chip.ext === UPDATED_CHIP" class="size-1.5 rounded-full bg-attention" aria-hidden="true" />
        <MessageSquareText v-else-if="chip.ext === NOTES_CHIP" class="size-3.5" />
        <Folder v-else-if="chip.ext.startsWith(FOLDER_CHIP)" class="size-3.5 text-muted-foreground" />
        <FileStatusIcon v-else :status="chip.ext.slice(7)" decorative class="size-3.5" />
      </template>
      <span :class="[chip.state === 'exclude' ? 'line-through' : '', named ? '' : 'sr-only']">{{ chip.label }}</span>
      <CountBadge :count="chip.count" :hued="chip.state === 'include'" />
    </Button>
    <Button v-if="chip.custom" variant="ghost" size="icon-xs" class="size-5" aria-label="Remove custom type" @click="emit('remove')">
      <X />
    </Button>
  </span>
</template>
