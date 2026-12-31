<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'

/** The + in front of a line. Press it for a note on that line, or drag it over more lines. The row it is in says when it shows. */
const emit = defineEmits<{ drag: []; open: [] }>()
</script>

<template>
  <Button
    variant="default"
    size="icon-xs"
    class="absolute z-10 size-4 rounded-[min(var(--radius),5px)] border-0 active:not-aria-[haspopup]:translate-y-0 data-guided:visible"
    title="Add a private note"
    data-guide="note"
    aria-label="Add a private note"
    @mousedown.prevent="emit('drag')"
    @click="(e: MouseEvent) => e.detail === 0 && emit('open')"
  >
    <!-- The sign is only the middle of its icon, so an icon as big as the button leaves a sign that fills it. Its weight is a class: the
         theme's own weight for icons wins over an attribute. -->
    <Plus class="size-[18px] stroke-[3.5]" />
  </Button>
</template>
