<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useTemplateRef, watch } from 'vue'
import { Check, ChevronDown, Copy, ExternalLink, FileCode, FileText, FolderTree, RefreshCw } from '@lucide/vue'
import type { PrFile } from '@pr-sift/core'
import { CARD, CARD_BODY, CARD_HEAD, CARD_TOP, HEAD_ICON, PAGE_HEAD, TRACK, TRACK_ITEM } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { fileContextKey } from '../diff/fileContext'
import { imageType } from '../diff/imageType'
import ImageDiff from '../diff/ImageDiff.vue'
import { fetchFileBytes } from '../review/pull'
import { cardsExpandKey, useExpandCommand } from '../tree/expandContext'
import type { Side } from '../nav/halves'
import CodeLines from './CodeLines.vue'
import CodePath from './CodePath.vue'
import MarkdownView from './MarkdownView.vue'
import { isMarkdown } from './markdown'
import type { SideRows } from './compare'
import type { Mark, PickedName, Place } from './place'
import { codeUrl, readFile, type CodeTree, type FileContent, type RepoRef } from './source'

const {
  file,
  repo,
  tree,
  line = 0,
  heading = '',
  focus = 0,
  nudge = 0,
  marks,
  asCode = false,
  alone = false,
  under,
  rows,
  side,
} = defineProps<{
  file: PrFile
  repo: RepoRef
  tree: CodeTree
  line?: number
  heading?: string
  /** The line to have on screen, when that is another one than `line`. */
  focus?: number
  nudge?: number
  marks?: ReadonlyMap<number, Mark[]>
  /** Something is looked for in the code, so a preview gives way to it. */
  asCode?: boolean
  /** The page itself, read at once. In a folder each file is a card, and waits until it is near. */
  alone?: boolean
  /** The folder on screen that the card is in. */
  under?: string
  /** What differs from the file beside it. */
  rows?: SideRows
  side?: Side
}>()
const emit = defineEmits<{ openFolder: [path: string]; open: [place: Place]; pick: [name: PickedName] }>()

const name = computed(() => file.filename.slice(file.filename.lastIndexOf('/') + 1))
const url = computed(() => codeUrl(repo, tree.ref, file.filename, line))
const image = computed(() => imageType(file.filename))
// An SVG is a picture and code at once.
const readable = computed(() => !image.value || image.value === 'image/svg+xml')

const VIEWS = ['Preview', 'Code'] as const
const markdown = computed(() => isMarkdown(file.filename))
const view = shallowRef<(typeof VIEWS)[number]>('Preview')
// A search result or a link to a line is about the code.
watch([() => file.filename, () => line], () => (view.value = line || asCode ? 'Code' : 'Preview'), { immediate: true })
watch(
  () => asCode,
  (now) => now && (view.value = 'Code'),
)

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
  <section ref="el" :data-file="file.filename" :data-closed="collapsed || undefined" :class="alone ? '' : CARD">
    <div :class="alone ? 'sticky top-0 z-10 bg-background' : [CARD_TOP, 'top-[52px]']">
      <div class="gap-1" :class="alone ? PAGE_HEAD : CARD_HEAD">
        <Button
          v-if="!alone"
          variant="ghost"
          size="icon-xs"
          :aria-label="collapsed ? 'Expand file' : 'Collapse file'"
          @click="collapsed = !collapsed"
        >
          <ChevronDown class="transition-transform" :class="collapsed ? '-rotate-90' : ''" />
        </Button>
        <slot name="start" />
        <slot name="path">
          <CodePath :path="file.filename" :root="repo.repo" :under="under" @open="emit('openFolder', $event)" />
          <span v-if="content?.kind === 'text'" class="ml-2 shrink-0 text-xs text-muted-foreground tabular-nums"
            >{{ content.lines.length.toLocaleString() }} {{ content.lines.length === 1 ? 'line' : 'lines' }}</span
          >
          <Skeleton v-else-if="near && readable && !content && !failed" class="ml-2 h-2.5 w-12 shrink-0" />
        </slot>
        <span class="min-w-2 flex-1" />
        <slot name="tools" />
        <div v-if="markdown" role="group" aria-label="Show" class="mr-1 flex shrink-0" :class="TRACK">
          <Button
            v-for="v in VIEWS"
            :key="v"
            variant="ghost"
            size="xs"
            :aria-pressed="view === v"
            :class="[TRACK_ITEM, alone ? '' : 'h-6']"
            @click="((view = v), (collapsed = false))"
            >{{ v }}</Button
          >
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="ghost" size="icon" :class="HEAD_ICON" title="Copy…" aria-label="Copy">
              <Check v-if="copied" class="text-success-fg" />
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
        <Button variant="ghost" size="icon" :class="HEAD_ICON" as-child title="Open on GitHub" aria-label="Open on GitHub">
          <a :href="url" target="_blank" rel="noreferrer"><ExternalLink /></a>
        </Button>
        <slot name="end" />
      </div>
    </div>

    <div :class="alone ? '' : CARD_BODY" :hidden.attr="collapsed ? 'until-found' : undefined" @beforematch="collapsed = false">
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
        <CodeLines
          v-if="content?.kind === 'text'"
          :lines="content.lines"
          :filename="file.filename"
          :line="line"
          :focus="focus"
          :nudge="nudge"
          :marks="marks"
          :rows="rows"
          :side="side"
          @pick="emit('pick', $event)"
        />
        <p v-else-if="content" class="p-4 text-xs text-muted-foreground">
          {{ content.kind === 'binary' ? 'This file is not text.' : 'This file is too big to show here.' }}
        </p>
        <div v-else-if="failed" class="flex items-center gap-3 p-4 text-xs text-muted-foreground">
          Could not read this file.
          <Button variant="outline" size="xs" @click="read"><RefreshCw /> Try again</Button>
        </div>
        <div v-else role="status" aria-label="Loading file" class="flex flex-col gap-3 pt-1 pr-5 pb-5 pl-9">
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
