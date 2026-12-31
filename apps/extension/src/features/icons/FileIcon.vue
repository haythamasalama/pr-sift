<script setup lang="ts">
import { computed } from 'vue'
import { File, Folder } from '@lucide/vue'
import type { FileIcons } from '../../lib/types'
import { useAppearance } from '../appearance/useAppearance'
import { useIcons } from './icons'

const {
  path,
  folder = false,
  set,
} = defineProps<{
  /** A file's path, or the name of a folder as its row shows it. */
  path: string
  folder?: boolean
  /** The set to draw from, when it is not the one picked in the settings. */
  set?: FileIcons
}>()

const { fileIcons } = useAppearance()
const from = computed(() => set ?? fileIcons.value)
const drawing = computed(() => (from.value === 'plain' ? null : useIcons().value?.drawingOf(path, folder, from.value)))
</script>

<template>
  <component :is="folder ? Folder : File" v-if="from === 'plain'" class="size-3.5 shrink-0 text-muted-foreground" />
  <svg
    v-else-if="drawing"
    class="size-4 shrink-0"
    :viewBox="`0 0 ${drawing.size} ${drawing.size}`"
    aria-hidden="true"
    v-html="drawing.body"
  />
  <span v-else class="size-4 shrink-0" />
</template>
