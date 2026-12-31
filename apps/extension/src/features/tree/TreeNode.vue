<script setup lang="ts">
import { computed, inject, provide, shallowRef, watch } from 'vue'
import { Check, ChevronRight, ChevronsDownUp, ChevronsUpDown, EyeOff, Minus } from '@lucide/vue'
import { Checkbox } from '@/components/ui/checkbox'
import { treeExpandKey, treeLayoutKey, useExpandCommand, type ExpandCommand } from './expandContext'
import { collectFiles } from '@pr-sift/core'
import type { PrFile, TreeNode } from '../../lib/types'
import FileIcon from '../icons/FileIcon.vue'
import TreeFile from './TreeFile.vue'
import { fadeOut } from './fadeOut'
import { VIEWED_CHECK, VIEWED_NAME } from './viewedCheck'
import { isHideClick } from '@/lib/hideGesture'

const { node, depth, selected, isViewed } = defineProps<{
  node: TreeNode
  depth: number
  selected: string
  isViewed: (f: PrFile) => boolean
}>()

const emit = defineEmits<{
  jumpFolder: [path: string]
  selectFile: [name: string]
  toggleViewed: [path: string, value: boolean]
  toggleFile: [file: PrFile, value: boolean]
  hideFolder: [path: string]
}>()

const expand = useExpandCommand(treeExpandKey)
const layout = inject(treeLayoutKey, null)

const viewedCount = computed(() => collectFiles(node).filter(isViewed).length)
const viewedState = computed(() => (viewedCount.value === 0 ? 'none' : viewedCount.value === node.count ? 'all' : 'some'))

// Like GitHub's file tree: every folder starts open.
const initiallyOpen = () => (expand && expand.value.n > 0 ? expand.value.open : true)
const open = shallowRef(initiallyOpen())

const subtree = shallowRef<ExpandCommand>({ open: expand?.value.open ?? false, n: expand && expand.value.n > 0 ? 1 : 0 })
provide(treeExpandKey, subtree)

function setSubtree(value: boolean) {
  open.value = value
  subtree.value = { open: value, n: subtree.value.n + 1 }
}

watch(
  () => expand?.value.n,
  () => {
    if (expand) setSubtree(expand.value.open)
  },
)

function jump() {
  open.value = true
  emit('jumpFolder', node.path)
}
</script>

<template>
  <div :data-leave="node.path">
    <div
      class="group relative flex h-[30px] cursor-pointer items-center gap-1.5 rounded-md px-1.5"
      :class="selected === node.path ? 'ps-chosen' : 'hover:bg-accent'"
      @contextmenu.prevent="emit('hideFolder', node.path)"
    >
      <button
        type="button"
        class="-mx-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground"
        :aria-label="open ? 'Collapse' : 'Expand'"
        @click="open = !open"
      >
        <ChevronRight :size="12" class="transition-transform" :class="open ? 'rotate-90' : ''" />
      </button>
      <Checkbox
        :class="VIEWED_CHECK"
        :model-value="viewedState === 'all' ? true : viewedState === 'some' ? 'indeterminate' : false"
        :title="viewedState === 'all' ? 'Mark the whole folder as not viewed' : 'Mark the whole folder as viewed'"
        :aria-label="viewedState === 'all' ? 'Mark the whole folder as not viewed' : 'Mark the whole folder as viewed'"
        @click.stop
        @update:model-value="emit('toggleViewed', node.path, viewedState !== 'all')"
      >
        <template #default="{ state }"><Minus v-if="state === 'indeterminate'" /><Check v-else /></template>
      </Checkbox>
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        data-guide="folder"
        :data-guide-path="node.path"
        @click="(e: MouseEvent) => (isHideClick(e) ? emit('hideFolder', node.path) : jump())"
      >
        <FileIcon :path="node.name" folder />
        <span class="truncate font-medium" :class="viewedState === 'all' ? VIEWED_NAME : ''">{{ node.name }}</span>
      </button>
      <span class="hidden shrink-0 items-center group-focus-within:flex group-hover:flex">
        <button
          type="button"
          class="flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
          title="Expand this folder and everything inside"
          aria-label="Expand folder tree"
          @click="setSubtree(true)"
        >
          <ChevronsUpDown :size="13" />
        </button>
        <button
          type="button"
          class="flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
          title="Collapse this folder and everything inside"
          aria-label="Collapse folder tree"
          @click="setSubtree(false)"
        >
          <ChevronsDownUp :size="13" />
        </button>
        <button
          type="button"
          class="flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
          title="Always hide this folder. Shift-click or right-click the folder does the same"
          aria-label="Hide folder"
          @click="emit('hideFolder', node.path)"
        >
          <EyeOff :size="13" />
        </button>
      </span>
    </div>

    <div
      v-if="open"
      class="ml-[9px] border-l"
      :class="layout?.guides === false ? 'border-transparent' : ''"
      :style="{ paddingLeft: `${layout?.indent ?? 6}px` }"
    >
      <TransitionGroup :css="false" @leave="fadeOut">
        <TreeNode
          v-for="d in node.dirs"
          :key="d.path"
          :node="d"
          :depth="depth + 1"
          :selected="selected"
          :is-viewed="isViewed"
          @jump-folder="emit('jumpFolder', $event)"
          @select-file="emit('selectFile', $event)"
          @toggle-viewed="(path, value) => emit('toggleViewed', path, value)"
          @toggle-file="(file, value) => emit('toggleFile', file, value)"
          @hide-folder="emit('hideFolder', $event)"
        />
        <TreeFile
          v-for="f in node.files"
          :key="f.filename"
          :file="f"
          :viewed="isViewed(f)"
          @select="emit('selectFile', f.filename)"
          @toggle="(value) => emit('toggleFile', f, value)"
        />
      </TransitionGroup>
    </div>
  </div>
</template>
