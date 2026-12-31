<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'

/** The + in front of a line. Press it for a note on that line, or drag it over more lines. The row it is in says when it shows. */
const emit = defineEmits<{ drag: []; open: [] }>()
</script>

<template>
  <Button
    variant="emphasis"
    size="icon-xs"
    class="absolute z-10 size-5 rounded-[6px] border-0 active:not-aria-[haspopup]:translate-y-0 data-guided:visible"
    title="Add a private note"
    data-guide="note"
    aria-label="Add a private note"
    @mousedown.prevent="emit('drag')"
    @click="(e: MouseEvent) => e.detail === 0 && emit('open')"
  >
    <Plus class="size-3.5" :stroke-width="2.75" />
  </Button>
</template>
