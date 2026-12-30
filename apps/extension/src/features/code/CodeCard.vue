<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { Check, ChevronDown, Copy, ExternalLink, FileCode, FileText, FolderTree, RefreshCw } from '@lucide/vue'
import { foldersAbove, type PrFile } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { fileContextKey } from '../diff/fileContext'
import { imageType } from '../diff/imageType'
import ImageDiff from '../diff/ImageDiff.vue'
import { fetchFileBytes } from '../review/pull'
import { cardsExpandKey, useExpandCommand } from '../tree/expandContext'
import CodeLines from './CodeLines.vue'
import MarkdownView from './MarkdownView.vue'
import { isMarkdown } from './markdown'
import type { Place } from './place'
import { codeUrl, readFile, type CodeTree, type FileContent, type RepoRef } from './source'

const {
  file,
  repo,
  tree,
  line = 0,
  heading = '',
  query = '',
  alone = false,
} = defineProps<{
  file: PrFile
  repo: RepoRef
  tree: CodeTree
  line?: number
  heading?: string
  query?: string
  /** The only card on screen, so it is read at once. In a folder each one waits until it is near. */
  alone?: boolean
}>()
const emit = defineEmits<{ openFolder: [path: string]; open: [place: Place] }>()

const folders = computed(() => foldersAbove(file.filename).map((path) => ({ path, name: path.slice(path.lastIndexOf('/') + 1) })))
const name = computed(() => file.filename.slice(file.filename.lastIndexOf('/') + 1))
const url = computed(() => codeUrl(repo, tree.ref, file.filename, line))
const image = computed(() => imageType(file.filename))
// An SVG is a picture and code at once.
const readable = computed(() => !image.value || image.value === 'image/svg+xml')

const VIEWS = ['Preview', 'Code'] as const
const markdown = computed(() => isMarkdown(file.filename))
const view = shallowRef<(typeof VIEWS)[number]>('Preview')
// A search result or a link to a line is about the code.
watch([() => file.filename, () => line, () => query], () => (view.value = line || query ? 'Code' : 'Preview'), { immediate: true })

const content = shallowRef<FileContent | null>(null)
const failed = shallowRef(false)
const near = shallowRef(alone)

async function read() {
  if (!near.value || !readable.value) return
  const wanted = file.filename
  const from = tree
  failed.value = false
  content.value = null
  try {
    const result = await readFile(repo, from, wanted)
    if (wanted === file.filename && from === tree) content.value = result
  } catch {
    if (wanted === file.filename && from === tree) failed.value = true
  }
}
watch([() => file.filename, () => tree.at, near], read, { immediate: true })

const expand = useExpandCommand(cardsExpandKey)
const collapsed = shallowRef(!alone && !!expand?.value.n && !expand.value.open)
watch(
  () => expand?.value.n,
  () => {
    if (expand) collapsed.value = !expand.value.open
  },
)

const el = useTemplateRef<HTMLElement>('el')
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (near.value || !el.value) return
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer?.disconnect()
      near.value = true
    },
    // The pane scrolls, not the page, and a margin only counts around the element that scrolls.
    { root: el.value.closest('main'), rootMargin: '800px 0px' },
  )
  observer.observe(el.value)
})
onBeforeUnmount(() => observer?.disconnect())

// Close to the real height, so the page moves little when the code arrives.
const waitingLines = computed(() => Math.min(24, Math.max(3, Math.round((tree.sizes.get(file.filename) || 900) / 34))))

provide(fileContextKey, {
  canExpand: shallowRef(true),
  loadLines: async () => (content.value?.kind === 'text' ? content.value.lines : []),
  loadImage: (picture) => fetchFileBytes(repo, tree.at, picture.filename),
  githubUrl: async () => url.value,
})

const copied = shallowRef(false)
async function copy(text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}
</script>

<template>
  <section ref="el" :data-file="file.filename" class="overflow-clip rounded-lg border bg-background">
    <div class="sticky top-3 z-10 flex h-[38px] items-center gap-2 bg-muted px-2.5" :class="collapsed ? '' : 'border-b'">
      <Button variant="ghost" size="icon-xs" :aria-label="collapsed ? 'Expand file' : 'Collapse file'" @click="collapsed = !collapsed">
        <ChevronDown class="transition-transform" :class="collapsed ? '-rotate-90' : ''" />
      </Button>
      <h2 class="flex min-w-0 flex-1 items-center overflow-hidden font-mono text-xs whitespace-nowrap" :title="file.filename">
        <span class="flex min-w-0 justify-end overflow-hidden text-muted-foreground">
          <span v-for="f in folders" :key="f.path" class="shrink-0">
            <button
              type="button"
              class="underline-offset-2 hover:text-foreground hover:underline"
              title="Open this folder"
              @click="emit('openFolder', f.path)"
            >
              {{ f.name }}</button>/</span
          >
        </span>
        <span class="max-w-full shrink-0 truncate font-medium">{{ name }}</span>
      </h2>
      <div v-if="markdown" role="group" aria-label="Show" class="flex shrink-0 gap-0.5 rounded-md border bg-background p-px">
        <Button
          v-for="v in VIEWS"
          :key="v"
          variant="ghost"
          size="xs"
          :aria-pressed="view === v"
          class="h-5 rounded-sm px-2 text-xs font-normal text-muted-foreground aria-pressed:bg-accent aria-pressed:text-foreground"
          @click="((view = v), (collapsed = false))"
          >{{ v }}</Button
        >
      </div>
      <span v-if="content?.kind === 'text'" class="shrink-0 text-xs text-muted-foreground tabular-nums"
        >{{ content.lines.length.toLocaleString() }} {{ content.lines.length === 1 ? 'line' : 'lines' }}</span
      >
      <Skeleton v-else-if="near && readable && !content && !failed" class="h-2.5 w-12 shrink-0" />
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="ghost" size="icon-xs" title="Copy…" aria-label="Copy">
            <Check v-if="copied" class="text-success" />
            <Copy v-else />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-48 text-xs">
          <DropdownMenuItem @select="copy(name)"><FileText /> Copy file name</DropdownMenuItem>
          <DropdownMenuItem @select="copy(file.filename)"><FolderTree /> Copy full path</DropdownMenuItem>
          <DropdownMenuItem :disabled="content?.kind !== 'text'" @select="content?.kind === 'text' && copy(content.text)"
            ><FileCode /> Copy code</DropdownMenuItem
          >
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="icon-xs" as-child title="Open on GitHub" aria-label="Open on GitHub">
        <a :href="url" target="_blank" rel="noreferrer"><ExternalLink /></a>
      </Button>
    </div>

    <div :hidden.attr="collapsed ? 'until-found' : undefined" @beforematch="collapsed = false">
      <ImageDiff v-if="image && near" plain :file="file" :github-url="url" :class="readable ? 'border-b' : ''" />
      <MarkdownView
        v-if="markdown && near && view === 'Preview'"
        :path="file.filename"
        :repo="repo"
        :tree="tree"
        :heading="heading"
        @open="emit('open', $event)"
      />
      <template v-else-if="readable">
        <CodeLines v-if="content?.kind === 'text'" :lines="content.lines" :filename="file.filename" :line="line" :query="query" />
        <p v-else-if="content" class="p-4 text-xs text-muted-foreground">
          {{ content.kind === 'binary' ? 'This file is not text.' : 'This file is too big to show here.' }}
        </p>
        <div v-else-if="failed" class="flex items-center gap-3 p-4 text-xs text-muted-foreground">
          Could not read this file.
          <Button variant="outline" size="xs" @click="read"><RefreshCw /> Try again</Button>
        </div>
        <div v-else role="status" aria-label="Loading file" class="flex flex-col gap-2 px-4 py-3">
          <div v-for="n in waitingLines" :key="n" class="flex h-2.5 gap-5">
            <Skeleton class="h-2.5 w-4 shrink-0" />
            <Skeleton
              v-if="n % 6"
              class="h-2.5"
              :style="{ width: `${18 + ((n * 37) % 45)}%`, marginLeft: `${[0, 20, 40, 40, 20][n % 5]}px` }"
            />
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
