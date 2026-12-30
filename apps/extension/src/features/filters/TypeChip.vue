<script setup lang="ts">
import { computed } from 'vue'
import { Folder, MessageSquareText, X } from '@lucide/vue'
import { FOLDER_CHIP, NOTES_CHIP } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { CHIP } from '@/components/controls'
import CountBadge from '@/components/CountBadge.vue'
import { isHideGesture } from '@/lib/hideGesture'
import type { ExtChip } from '../../lib/types'
import FileStatusIcon from '../diff/FileStatusIcon.vue'
import { UPDATED_CHIP } from './useFileFilter'

/** A file type, a kind of change or a folder. A click shows only it, and a shift-click or a right-click always hides it. */
const { chip } = defineProps<{ chip: ExtChip }>()
const emit = defineEmits<{ toggle: [hide: boolean]; remove: [] }>()

const isType = computed(() => !chip.ext.includes(':'))
const title = computed(() => {
  if (chip.ext === UPDATED_CHIP && !chip.state) return 'Changed since you viewed them, or new. Click to show only these'
  const kind = chip.ext.startsWith(FOLDER_CHIP) ? 'folder' : 'type'
  return chip.state === 'include'
    ? `Showing only this ${kind}. Click to undo`
    : chip.state === 'exclude'
      ? 'Always hidden. Click to show again'
      : `Click to show only this ${kind}. Shift-click or right-click to always hide it`
})
</script>

<template>
  <span class="inline-flex items-center">
    <Button
      size="xs"
      :variant="chip.state === 'include' ? 'default' : 'outline'"
      :aria-pressed="chip.state === 'include'"
      :title="title"
      :class="[CHIP, isType ? 'font-mono' : '', chip.state === 'exclude' ? 'text-muted-foreground' : '']"
      @click="(e: MouseEvent) => emit('toggle', isHideGesture(e))"
      @contextmenu.prevent="emit('toggle', true)"
    >
      <template v-if="!isType">
        <span v-if="chip.ext === UPDATED_CHIP" class="size-1.5 rounded-full bg-attention" aria-hidden="true" />
        <MessageSquareText v-else-if="chip.ext === NOTES_CHIP" class="size-3 text-attention" />
        <Folder v-else-if="chip.ext.startsWith(FOLDER_CHIP)" class="size-3.5 text-muted-foreground" />
        <FileStatusIcon v-else :status="chip.ext.slice(7)" decorative class="size-3.5" />
      </template>
      <span :class="chip.state === 'exclude' ? 'line-through' : ''">{{ chip.label }}</span>
      <CountBadge :count="chip.count" :filled="chip.state === 'include'" />
    </Button>
    <Button v-if="chip.custom" variant="ghost" size="icon-xs" class="size-5" aria-label="Remove custom type" @click="emit('remove')">
      <X />
    </Button>
  </span>
</template>
