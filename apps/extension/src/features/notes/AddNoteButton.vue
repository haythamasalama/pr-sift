<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'

/** The + in front of a line: a dot in the colours of a branch's name, round in every theme. Press it for a note on that line, or drag it over more lines. The row it is in says when it shows. */
const emit = defineEmits<{ drag: []; open: [] }>()
</script>

<template>
  <Button
    variant="default"
    size="icon-xs"
    class="absolute z-10 size-4 rounded-full border-0 bg-[color-mix(in_srgb,var(--branch)_16%,var(--background))] text-branch inset-ring inset-ring-[color-mix(in_srgb,var(--branch)_38%,var(--background))] hover:bg-[color-mix(in_srgb,var(--branch)_26%,var(--background))] active:not-aria-[haspopup]:translate-y-0 data-guided:visible"
    title="Add a private note"
    data-guide="note"
    aria-label="Add a private note"
    @mousedown.prevent="emit('drag')"
    @click="(e: MouseEvent) => e.detail === 0 && emit('open')"
  >
    <!-- Its ground is opaque, since it lies on added and removed lines too. The sign is only the middle of its icon, so an icon as big as the button leaves a sign that fills it. Its weight is a class: the
         theme's own weight for icons wins over an attribute. -->
    <Plus class="size-[17px] stroke-[3.25]" />
  </Button>
</template>
