<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { excerpt, type PrFile } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { ROW } from '@/components/controls'
import FileIcon from '../icons/FileIcon.vue'

/** The files with the words in their name or path. */
const {
  words,
  files,
  current = '',
} = defineProps<{
  words: string
  files: PrFile[]
  /** The file on screen. */
  current?: string
}>()
const emit = defineEmits<{ open: [path: string] }>()

const FIRST = 6
const everyName = shallowRef(false)
watch(
  () => words,
  () => (everyName.value = false),
)
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const folderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))
const names = computed(() =>
  files.slice(0, everyName.value ? 200 : FIRST).map(({ filename }) => ({
    path: filename,
    ...excerpt(nameOf(filename), words.trim().split(/\s+/)[0]!),
  })),
)
</script>

<template>
  <section v-if="files.length" aria-label="Files">
    <h2 class="flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground">
      Files <CountBadge :count="files.length.toLocaleString()" />
    </h2>
    <button
      v-for="name in names"
      :key="name.path"
      type="button"
      data-name
      :class="[ROW, 'gap-2 px-2.5', current === name.path ? 'ps-chosen hover:bg-chosen' : '']"
      :title="name.path"
      @click="emit('open', name.path)"
    >
      <FileIcon :path="name.path" />
      <span class="max-w-[75%] shrink-0 truncate"
        >{{ name.before
        }}<mark v-if="name.match" class="rounded-[min(var(--radius),2px)] bg-attention/30 text-inherit">{{ name.match }}</mark
        >{{ name.after }}</span
      >
      <span class="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">{{ folderOf(name.path) }}</span>
    </button>
    <button
      v-if="files.length > names.length && !everyName"
      type="button"
      class="flex h-7 items-center rounded-md pr-2 pl-8 text-xs text-muted-foreground hover:text-foreground"
      @click="everyName = true"
    >
      {{ (files.length - names.length).toLocaleString() }} more
    </button>
  </section>
</template>
