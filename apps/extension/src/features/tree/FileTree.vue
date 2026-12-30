<script setup lang="ts">
import { computed, provide, shallowRef, watch } from 'vue'
import { ChevronsDownUp, ChevronsUpDown } from '@lucide/vue'
import CountBadge from '@/components/CountBadge.vue'
import { TOOL, TOOL_ICON } from '@/components/controls'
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
  <div class="flex min-h-0 flex-1 flex-col gap-1 text-[13px]">
    <div class="flex h-[34px] shrink-0 items-center gap-0.5">
      <Button
        variant="ghost"
        size="xs"
        :class="TOOL"
        :title="selected === '' ? `${viewedCount} of ${tree.count} files viewed` : 'Show all folders'"
        @click="showAll"
      >
        All folders <CountBadge :count="`${viewedCount}/${tree.count}`" />
      </Button>
      <span class="flex-1" />
      <slot name="tools" />
      <Button
        variant="ghost"
        size="icon-xs"
        :class="TOOL_ICON"
        title="Expand all folders"
        aria-label="Expand all folders"
        @click="setAll(true)"
        ><ChevronsUpDown
      /></Button>
      <Button
        variant="ghost"
        size="icon-xs"
        :class="TOOL_ICON"
        title="Collapse all folders"
        aria-label="Collapse all folders"
        @click="setAll(false)"
        ><ChevronsDownUp
      /></Button>
    </div>
    <nav aria-label="Files" class="-mx-1 min-h-0 flex-1 overflow-auto px-1 pb-2">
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
  </div>
</template>
