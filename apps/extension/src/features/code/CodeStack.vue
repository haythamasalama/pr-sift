<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { ChevronsDownUp, ChevronsUpDown } from '@lucide/vue'
import type { PrFile } from '@pr-sift/core'
import { PAGE_HEAD, TOOL_ICON } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { cardsExpandKey, type ExpandCommand } from '../tree/expandContext'
import CodeCard from './CodeCard.vue'
import CodePath from './CodePath.vue'
import type { PickedName, Place } from './place'
import type { CodeTree, RepoRef } from './source'

const { path, files, repo, tree } = defineProps<{ path: string; files: PrFile[]; repo: RepoRef; tree: CodeTree }>()
const emit = defineEmits<{ openFolder: [path: string]; open: [place: Place]; pick: [path: string, name: PickedName] }>()

// More cards are added as the end comes near, so a folder with thousands of files does not read them all.
const BATCH = 30
const limit = shallowRef(BATCH)
const shown = computed(() => files.slice(0, limit.value))
watch(
  () => path,
  () => (limit.value = BATCH),
)

const expand = shallowRef<ExpandCommand>({ open: true, n: 0 })
provide(cardsExpandKey, expand)
const setAll = (open: boolean) => (expand.value = { open, n: expand.value.n + 1 })

const end = useTemplateRef<HTMLElement>('end')
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (!end.value) return
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting) || limit.value >= files.length) return
      limit.value += BATCH
      // The end may still be near after a batch of small files, and that is not a change the observer reports.
      observer?.unobserve(end.value!)
      requestAnimationFrame(() => end.value && observer?.observe(end.value))
    },
    { root: end.value.closest('main'), rootMargin: '1500px 0px' },
  )
  observer.observe(end.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div>
    <div class="sticky top-0 z-20 gap-2 bg-background" :class="PAGE_HEAD">
      <slot name="path">
        <CodePath :path="path" :root="repo.repo" @open="emit('openFolder', $event)" />
        <span class="shrink-0 text-xs text-muted-foreground tabular-nums"
          >{{ files.length.toLocaleString() }} {{ files.length === 1 ? 'file' : 'files' }}</span
        >
      </slot>
      <span class="ml-auto flex shrink-0">
        <Button
          variant="ghost"
          size="icon-xs"
          :class="TOOL_ICON"
          title="Expand all files"
          aria-label="Expand all files"
          @click="setAll(true)"
          ><ChevronsUpDown
        /></Button>
        <Button
          variant="ghost"
          size="icon-xs"
          :class="TOOL_ICON"
          title="Collapse all files"
          aria-label="Collapse all files"
          @click="setAll(false)"
          ><ChevronsDownUp
        /></Button>
      </span>
    </div>
    <div class="flex flex-col gap-3 px-5 pb-5">
      <Empty v-if="!files.length" class="border-0">
        <EmptyHeader><EmptyTitle class="text-sm">No files match these filters</EmptyTitle></EmptyHeader>
      </Empty>
      <CodeCard
        v-for="f in shown"
        :key="f.filename"
        :file="f"
        :repo="repo"
        :tree="tree"
        :under="path"
        @open-folder="emit('openFolder', $event)"
        @open="emit('open', $event)"
        @pick="emit('pick', f.filename, $event)"
      />
      <div ref="end" aria-hidden="true" />
    </div>
  </div>
</template>
