<script setup lang="ts">
import { ArrowLeftRight, PanelLeft, PanelRight, X } from '@lucide/vue'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu'
import type { Side } from './halves'

/** What a right click on a tab offers: the split, without dragging. */
const { paired = false, disabled = false } = defineProps<{
  /** The tab is one of the two that share the page. */
  paired?: boolean
  /** No room for two, so the browser's own menu opens. */
  disabled?: boolean
}>()
const emit = defineEmits<{ split: [side: Side]; swap: []; apart: [] }>()
</script>

<template>
  <ContextMenu>
    <ContextMenuTrigger as-child :disabled="disabled"><slot /></ContextMenuTrigger>
    <ContextMenuContent class="w-44">
      <template v-if="paired">
        <ContextMenuItem @select="emit('swap')"><ArrowLeftRight class="text-muted-foreground" />Swap sides</ContextMenuItem>
        <ContextMenuItem @select="emit('apart')"><X class="text-muted-foreground" />Separate tabs</ContextMenuItem>
      </template>
      <template v-else>
        <ContextMenuItem @select="emit('split', 'right')"><PanelRight class="text-muted-foreground" />Split right</ContextMenuItem>
        <ContextMenuItem @select="emit('split', 'left')"><PanelLeft class="text-muted-foreground" />Split left</ContextMenuItem>
      </template>
    </ContextMenuContent>
  </ContextMenu>
</template>
