<script setup lang="ts">
import CountBadge from '@/components/CountBadge.vue'
import CodeMark from '@/components/CodeMark.vue'
import DiffSplitIcon from '@/components/DiffSplitIcon.vue'
import DiffUnifiedIcon from '@/components/DiffUnifiedIcon.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { Check, ChevronDown, Copy, ExternalLink, FileDiff, FileText, FolderTree, ListPlus, MessageSquare } from '@lucide/vue'
import { CARD, CARD_BODY, CARD_HEAD, CARD_TOP, TOOL_ICON } from '@/components/controls'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { useDiffMode } from './diffMode'
import { cardsExpandKey, useExpandCommand } from '../tree/expandContext'
import type { PrFile } from '../../lib/types'
import DiffTable from './DiffTable.vue'
import { useFileContext } from './fileContext'
import ImageDiff from './ImageDiff.vue'
import { imageType } from './imageType'
import FileStatusIcon from './FileStatusIcon.vue'
import { useFreshness } from '../review/freshness'
import { mountWhenIdle } from '../../lib/mountQueue'
import { plainClick } from '../nav/clicks'

const { file, viewed } = defineProps<{ file: PrFile; viewed: boolean }>()
const fresh = useFreshness(() => file)
const emit = defineEmits<{ viewed: [value: boolean] }>()

const fileContext = useFileContext()
const githubUrl = shallowRef(file.blob_url)
watch(
  () => file.filename,
  async (name) => {
    if (fileContext) githubUrl.value = await fileContext.githubUrl(name)
  },
  { immediate: true },
)
// A deleted file is not in the code any more.
const codeHref = computed(() => (file.status === 'removed' ? undefined : fileContext?.inCode?.href(file.filename)))
const commentCount = computed(() => fileContext?.comments?.value.get(file.filename) ?? 0)
const expandable = computed(() => !!fileContext?.canExpand.value && file.status !== 'added' && file.status !== 'removed')

const isImage = computed(() => imageType(file.filename) !== null)

const globalMode = useDiffMode()
const override = shallowRef<'unified' | 'split' | null>(null)
const mode = computed(() => override.value ?? globalMode.value)
watch(globalMode, () => (override.value = null))

const el = useTemplateRef<HTMLElement>('el')
const seen = shallowRef(false)
const expandCommand = useExpandCommand(cardsExpandKey)
// A card that mounts after an expand or collapse all follows it, not just its viewed state.
const collapsed = shallowRef(expandCommand?.value.n ? !expandCommand.value.open : viewed)
watch(
  () => viewed,
  (value) => (collapsed.value = value),
)
watch(
  () => expandCommand?.value.n,
  () => {
    if (expandCommand) collapsed.value = !expandCommand.value.open
  },
)
const flashing = shallowRef(false)
const copied = shallowRef(false)
const fileName = computed(() => file.filename.split('/').pop() ?? file.filename)
const addedLines = computed(() =>
  (file.patch ?? '')
    .split('\n')
    .filter((line) => line.startsWith('+'))
    .map((line) => line.slice(1))
    .join('\n'),
)

async function copy(text: string) {
  await navigator.clipboard.writeText(text)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}
// A long line goes on under itself, about 120 letters at a time.
const linesOf = (patch: string) => patch.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 120)), 0)
const estimatedHeight = computed(() => (file.patch ? Math.min(linesOf(file.patch) * 21 + 8, 40000) : 64))
// The code is built when the card comes near the screen, or else when the browser is idle, and then it stays, so the
// browser's find (Ctrl+F or Cmd+F) can reach every file. Off screen it costs little: content-visibility skips its
// layout and paint until it is scrolled to. A collapsed card keeps its code hidden until found: find still matches
// inside it, and a match opens the card.
let observer: IntersectionObserver | undefined
let dropIdle = () => {}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) show()
    },
    { rootMargin: '1500px 0px' },
  )
  if (el.value) observer.observe(el.value)
  dropIdle = mountWhenIdle(show)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  dropIdle()
})

function show() {
  if (seen.value) return
  seen.value = true
  observer?.disconnect()
  dropIdle()
}

function reveal() {
  collapsed.value = false
  show()
}

async function showComments() {
  reveal()
  await nextTick()
  el.value?.querySelector('[data-thread]')?.scrollIntoView({ block: 'center' })
}

/** Marks the file just picked, in its own border: a ring around the card is cut by the strip above a stuck header. */
function flash() {
  flashing.value = true
  setTimeout(() => (flashing.value = false), 1400)
}

defineExpose({ reveal, flash, el })
</script>

<template>
  <section
    ref="el"
    :data-file="file.filename"
    :data-closed="collapsed || undefined"
    class="mb-3 scroll-mt-3 before:transition-colors before:duration-(--fade) after:transition-colors after:duration-(--fade)"
    :class="[CARD, flashing ? '[--fade:150ms] [--line:color-mix(in_oklab,var(--primary)_60%,transparent)]' : '[--fade:700ms]']"
  >
    <div class="top-3" :class="CARD_TOP">
      <div class="gap-2 transition-colors duration-(--fade)" :class="CARD_HEAD">
        <Button variant="ghost" size="icon-sm" :aria-label="collapsed ? 'Expand file' : 'Collapse file'" @click="collapsed = !collapsed">
          <ChevronDown class="transition-transform" :class="collapsed ? '-rotate-90' : ''" />
        </Button>
        <div class="flex items-center gap-1.5" title="Mark as viewed">
          <Checkbox :id="`viewed-${file.filename}`" :model-value="viewed" @update:model-value="(value) => emit('viewed', value === true)" />
          <Label :for="`viewed-${file.filename}`" class="text-xs font-normal text-muted-foreground">Viewed</Label>
        </div>
        <FileStatusIcon :status="file.status" class="size-4" />
        <button type="button" class="min-w-0 truncate text-left font-mono text-xs" @click="collapsed = !collapsed">
          <span class="text-muted-foreground">{{ file.filename.slice(0, -fileName.length) }}</span><span class="font-medium">{{
            fileName
          }}</span>
        </button>
        <Badge
          v-if="fresh === 'updated'"
          variant="outline"
          class="shrink-0 border-attention/50 font-semibold text-attention"
          title="This file changed after you marked it viewed"
        >
          Changed since last view
        </Badge>
        <Badge
          v-else-if="fresh === 'changed'"
          variant="outline"
          class="shrink-0 border-attention/50 font-semibold text-attention"
          title="Changed by the latest push"
        >
          Updated
        </Badge>
        <Badge
          v-else-if="fresh === 'new'"
          variant="outline"
          class="shrink-0 border-success-fg/50 font-semibold text-success-fg"
          title="Added to the pull request since you opened it"
        >
          Added
        </Badge>
        <span class="flex-1" />
        <button
          v-if="commentCount"
          type="button"
          class="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          :title="`${commentCount} comment${commentCount === 1 ? '' : 's'} on GitHub. Show them.`"
          @click="showComments"
        >
          <MessageSquare class="size-3.5" /><CountBadge :count="commentCount" />
        </button>
        <span class="text-xs text-add-fg">+{{ file.additions }}</span>
        <span class="mr-1 text-xs text-del-fg">−{{ file.deletions }}</span>
        <Button
          v-if="file.patch"
          variant="ghost"
          size="icon-sm"
          :class="TOOL_ICON"
          :title="mode === 'split' ? 'Show this file as unified' : 'Show this file as split'"
          :aria-label="mode === 'split' ? 'Show this file as unified' : 'Show this file as split'"
          @click="override = mode === 'split' ? 'unified' : 'split'"
        >
          <DiffUnifiedIcon v-if="mode === 'split'" />
          <DiffSplitIcon v-else />
        </Button>
        <Button
          v-if="codeHref"
          as-child
          variant="ghost"
          size="icon-sm"
          :class="TOOL_ICON"
          title="Open the whole file in Code"
          aria-label="Open in Code"
        >
          <a :href="codeHref" @click="plainClick($event, () => fileContext!.inCode!.open(file.filename))"><CodeMark /></a>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="ghost" size="icon-sm" :class="TOOL_ICON" title="Copy…" aria-label="Copy">
              <Check v-if="copied" class="text-success-fg" />
              <Copy v-else />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-48 text-xs">
            <DropdownMenuItem @select="copy(fileName)"><FileText /> Copy file name</DropdownMenuItem>
            <DropdownMenuItem @select="copy(file.filename)"><FolderTree /> Copy full path</DropdownMenuItem>
            <DropdownMenuItem :disabled="!file.patch" @select="copy(file.patch ?? '')"><FileDiff /> Copy diff</DropdownMenuItem>
            <DropdownMenuItem :disabled="!addedLines" @select="copy(addedLines)"><ListPlus /> Copy added lines</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="ghost"
          size="icon-sm"
          as-child
          :class="TOOL_ICON"
          title="Open this file in the pull request on GitHub"
          aria-label="Open on GitHub"
        >
          <a :href="githubUrl" target="_blank" rel="noreferrer"><ExternalLink /></a>
        </Button>
      </div>
    </div>

    <div v-if="seen" :class="CARD_BODY" :hidden.attr="collapsed ? 'until-found' : undefined" @beforematch="collapsed = false">
      <ImageDiff v-if="isImage" :file="file" :github-url="githubUrl" />
      <div
        v-if="file.patch || !isImage"
        data-code
        :style="{ contentVisibility: 'auto', containIntrinsicSize: `auto ${estimatedHeight}px` }"
      >
        <DiffTable v-if="file.patch" :filename="file.filename" :patch="file.patch" :mode="mode" :expandable="expandable" />
        <p v-else class="p-4 text-xs text-muted-foreground">No inline diff available (binary, renamed without changes, or too large).</p>
      </div>
    </div>
    <div v-else-if="!collapsed" :style="{ height: estimatedHeight + 'px' }" />
  </section>
</template>
