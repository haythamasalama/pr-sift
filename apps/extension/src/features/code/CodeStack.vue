<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { ChevronsDownUp, ChevronsUpDown } from '@lucide/vue'
import type { PrFile } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { cardsExpandKey, type ExpandCommand } from '../tree/expandContext'
import FileIcon from '../icons/FileIcon.vue'
import CodeCard from './CodeCard.vue'
import type { Place } from './place'
import type { CodeTree, RepoRef } from './source'

const { path, files, repo, tree } = defineProps<{ path: string; files: PrFile[]; repo: RepoRef; tree: CodeTree }>()
const emit = defineEmits<{ openFolder: [path: string]; open: [place: Place] }>()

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
  <div class="flex flex-col gap-3">
    <div class="flex h-6 items-center gap-2">
      <FileIcon :path="path" folder />
      <h2 class="min-w-0 truncate text-sm font-semibold" :title="path">{{ path || 'All folders' }}</h2>
      <span class="shrink-0 text-xs text-muted-foreground tabular-nums"
        >{{ files.length.toLocaleString() }} {{ files.length === 1 ? 'file' : 'files' }}</span
      >
      <span class="ml-auto flex shrink-0 gap-0.5">
        <Button
          variant="ghost"
          size="icon-xs"
          class="text-muted-foreground hover:text-foreground [&_svg]:size-[13px]"
          title="Expand all files"
          aria-label="Expand all files"
          @click="setAll(true)"
          ><ChevronsUpDown
        /></Button>
        <Button
          variant="ghost"
          size="icon-xs"
          class="text-muted-foreground hover:text-foreground [&_svg]:size-[13px]"
          title="Collapse all files"
          aria-label="Collapse all files"
          @click="setAll(false)"
          ><ChevronsDownUp
        /></Button>
      </span>
    </div>
    <Empty v-if="!files.length" class="border-0">
      <EmptyHeader><EmptyTitle class="text-sm">No files match these filters</EmptyTitle></EmptyHeader>
    </Empty>
    <CodeCard
      v-for="f in shown"
      :key="f.filename"
      :file="f"
      :repo="repo"
      :tree="tree"
      @open-folder="emit('openFolder', $event)"
      @open="emit('open', $event)"
    />
    <div ref="end" aria-hidden="true" />
  </div>
</template>
