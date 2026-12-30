<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight } from '@lucide/vue'
import { foldersAbove } from '@pr-sift/core'

/** Where a file or a folder is. Each folder on the way opens on a click, and the repository opens every file. */
const { path, root, under } = defineProps<{
  path: string
  root: string
  /** The folder on screen. Its cards leave out the way to it, which stands over them. */
  under?: string
}>()
const emit = defineEmits<{ open: [path: string] }>()

const nameOf = (at: string) => at.slice(at.lastIndexOf('/') + 1)
const folders = computed(() => {
  if (!path) return []
  const above = foldersAbove(path)
  if (under !== undefined) return above.filter((at) => at.length > under.length).map((at) => ({ path: at, name: nameOf(at) }))
  return [{ path: '', name: root }, ...above.map((at) => ({ path: at, name: nameOf(at) }))]
})
</script>

<template>
  <!-- A path with no room loses its start, not the folders next to the name. -->
  <h2 class="flex min-w-0 items-center overflow-hidden whitespace-nowrap" :title="path || root">
    <span class="flex min-w-0 justify-end overflow-hidden text-muted-foreground">
      <span v-for="f in folders" :key="f.path" class="flex shrink-0 items-center">
        <button
          type="button"
          class="hover:text-foreground"
          :title="f.path ? 'Open this folder' : 'Show every file'"
          @click="emit('open', f.path)"
        >
          {{ f.name }}</button><ChevronRight aria-hidden="true" class="mx-[5px] size-3 opacity-60" />
      </span>
    </span>
    <span class="max-w-full shrink-0 truncate font-medium">{{ nameOf(path) || root }}</span>
  </h2>
</template>
