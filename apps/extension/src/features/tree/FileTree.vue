<script setup lang="ts">
import { computed, provide, shallowRef, watch } from 'vue'
import { ChevronsDownUp, ChevronsUpDown } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { treeExpandKey, treeLayoutKey, treeOpenFileKey, type ExpandCommand } from './expandContext'
import { collectFiles, compactTree } from '@pr-sift/core'
import type { PrFile, TreeNode } from '../../lib/types'
import TreeFile from './TreeFile.vue'
import TreeNodeView from './TreeNode.vue'
import { fadeOut, markLeaving } from './fadeOut'

const {
  tree,
  selected,
  isViewed,
  search = '',
  indent = 6,
  guides = true,
} = defineProps<{
  tree: TreeNode
  search?: string
  indent?: number
  guides?: boolean
  selected: string
  isViewed: (f: PrFile) => boolean
}>()

const emit = defineEmits<{
  selectFolder: [path: string]
  jumpFolder: [path: string]
  selectFile: [name: string]
  toggleViewed: [path: string, value: boolean]
  toggleFile: [file: PrFile, value: boolean]
  hideFolder: [path: string]
}>()

const expand = shallowRef<ExpandCommand>({ open: true, n: 0 })
provide(treeExpandKey, expand)
provide(
  treeLayoutKey,
  computed(() => ({ indent, guides })),
)
provide(treeOpenFileKey, shallowRef(''))
const setAll = (open: boolean) => (expand.value = { open, n: expand.value.n + 1 })

watch(
  () => search.trim(),
  (query) => {
    if (query) setAll(true)
  },
)

function showAll() {
  emit('selectFolder', '')
  emit('jumpFolder', '')
}

function toggleViewed(path: string, value: boolean) {
  if (value) markLeaving(path)
  emit('toggleViewed', path, value)
}

function toggleFile(file: PrFile, value: boolean) {
  if (value) markLeaving(file.filename)
  emit('toggleFile', file, value)
}

const compact = computed(() => compactTree(tree))
const viewedCount = computed(() => collectFiles(tree).filter(isViewed).length)
</script>

<template>
  <nav class="h-full overflow-auto px-2 pb-2 text-[13px]">
    <div class="sticky top-0 z-10 -mx-2 mb-0 flex h-9 items-center gap-1 bg-sidebar px-3.5 pt-1">
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center gap-1.5 self-stretch text-left text-[11px] font-medium tracking-wide uppercase"
        :class="selected === '' ? 'text-muted-foreground' : 'text-muted-foreground hover:text-foreground'"
        :title="selected === '' ? undefined : 'Show all folders'"
        @click="showAll"
      >
        All folders
        <span class="font-normal tracking-normal tabular-nums" :title="`${viewedCount} of ${tree.count} files viewed`"
          >{{ viewedCount }}/{{ tree.count }}</span
        >
      </button>
      <Button
        variant="ghost"
        size="icon-xs"
        class="size-[22px] text-muted-foreground hover:text-foreground [&_svg]:size-[13px]"
        title="Expand all folders"
        aria-label="Expand all folders"
        @click="setAll(true)"
        ><ChevronsUpDown
      /></Button>
      <Button
        variant="ghost"
        size="icon-xs"
        class="size-[22px] text-muted-foreground hover:text-foreground [&_svg]:size-[13px]"
        title="Collapse all folders"
        aria-label="Collapse all folders"
        @click="setAll(false)"
        ><ChevronsDownUp
      /></Button>
    </div>

    <TransitionGroup :css="false" @leave="fadeOut">
      <TreeNodeView
        v-for="d in compact.dirs"
        :key="d.path"
        :node="d"
        :depth="0"
        :selected="selected"
        :is-viewed="isViewed"
        @jump-folder="emit('jumpFolder', $event)"
        @select-file="emit('selectFile', $event)"
        @toggle-viewed="toggleViewed"
        @toggle-file="toggleFile"
        @hide-folder="emit('hideFolder', $event)"
      />
      <TreeFile
        v-for="f in compact.files"
        :key="f.filename"
        :file="f"
        :viewed="isViewed(f)"
        @select="emit('selectFile', f.filename)"
        @toggle="(value) => toggleFile(f, value)"
      />
    </TransitionGroup>
  </nav>
</template>
