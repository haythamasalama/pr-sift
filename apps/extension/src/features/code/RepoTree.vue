<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { ChevronRight, ChevronsDownUp, ChevronsUpDown, EyeOff } from '@lucide/vue'
import { compactTree, folderPaths, foldersAbove, treeRows, type TreeNode } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { isHideGesture } from '@/lib/hideGesture'
import FileIcon from '../icons/FileIcon.vue'
import type { Place } from './place'

const {
  tree,
  total,
  place,
  narrowed = false,
  query = '',
  indent = 6,
  guides = true,
} = defineProps<{
  tree: TreeNode
  /** Files in the repository, before any filter. */
  total: number
  place: Place
  /** A search or a filter picked these files, so every folder opens to show them. */
  narrowed?: boolean
  /** The file name being looked for. */
  query?: string
  indent?: number
  guides?: boolean
}>()
const emit = defineEmits<{ open: [place: Place]; hideFolder: [path: string]; searchCode: [] }>()

// A small repository opens every folder, as a review does. In a big one that would bury the folders themselves.
const OPEN_ALL_UP_TO = 200
const ROW = 28
const SPARE = 12

const compact = computed(() => compactTree(tree))
const all = () => new Set(folderPaths(compact.value))
const above = (at: Place) => [...foldersAbove(at.path), ...(at.kind === 'folder' && at.path ? [at.path] : [])]
const open = shallowRef<ReadonlySet<string>>(total <= OPEN_ALL_UP_TO ? all() : new Set(above(place)))
let beforeNarrowing: ReadonlySet<string> | null = null

watch(
  [() => narrowed, compact],
  ([now]) => {
    if (now) {
      beforeNarrowing ??= open.value
      open.value = all()
    } else if (beforeNarrowing) {
      open.value = new Set([...beforeNarrowing, ...above(place)])
      beforeNarrowing = null
      void reveal()
    }
  },
  { immediate: true },
)

const rows = computed(() => treeRows(compact.value, open.value))

// Only the rows on screen exist, so a repository with 50,000 files scrolls like one with fifty.
const scroller = useTemplateRef<HTMLElement>('scroller')
const { height } = useElementSize(scroller)
const top = shallowRef(0)
const first = computed(() => Math.max(0, Math.min(Math.floor(top.value / ROW), rows.value.length) - SPARE))
const shown = computed(() => rows.value.slice(first.value, first.value + Math.ceil((height.value || 900) / ROW) + 2 * SPARE))

const step = computed(() => 10 + indent)
const isHere = (path: string) => place.path === path

function toggle(path: string) {
  const next = new Set(open.value)
  if (!next.delete(path)) next.add(path)
  open.value = next
}

function pick(row: { kind: 'file' | 'folder'; path: string }, event: MouseEvent) {
  if (row.kind === 'folder' && isHideGesture(event)) return emit('hideFolder', row.path)
  emit('open', { kind: row.kind, path: row.path })
}

async function reveal() {
  const missing = above(place).filter((path) => !open.value.has(path))
  if (missing.length) open.value = new Set([...open.value, ...missing])
  await nextTick()
  const el = scroller.value
  const at = rows.value.findIndex((row) => row.path === place.path)
  if (!el || at < 0) return
  const from = at * ROW
  if (from < el.scrollTop || from + 3 * ROW > el.scrollTop + el.clientHeight) el.scrollTop = Math.max(0, from - el.clientHeight / 2)
}
watch(() => place, reveal)
onMounted(() => {
  // A README that opened by itself sits below every folder, and going there would hide them.
  if (place.kind === 'folder' || place.path.includes('/')) void reveal()
})
</script>

<template>
  <nav
    ref="scroller"
    aria-label="Files"
    class="h-full overflow-auto px-2 pb-2 text-[13px]"
    @scroll.passive="top = scroller?.scrollTop ?? 0"
  >
    <div class="sticky top-0 z-10 -mx-2 flex h-9 items-center gap-1 bg-sidebar px-3.5 pt-1">
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center gap-1.5 self-stretch text-left text-[11px] font-medium tracking-wide text-muted-foreground uppercase hover:text-foreground"
        title="Show every file, one under the other"
        @click="emit('open', { kind: 'folder', path: '' })"
      >
        All folders
        <span class="font-normal tracking-normal tabular-nums">{{ tree.count === total ? total : `${tree.count}/${total}` }}</span>
      </button>
      <Button
        variant="ghost"
        size="icon-xs"
        class="size-[22px] text-muted-foreground hover:text-foreground [&_svg]:size-[13px]"
        title="Expand all folders"
        aria-label="Expand all folders"
        @click="open = all()"
        ><ChevronsUpDown
      /></Button>
      <Button
        variant="ghost"
        size="icon-xs"
        class="size-[22px] text-muted-foreground hover:text-foreground [&_svg]:size-[13px]"
        title="Collapse all folders"
        aria-label="Collapse all folders"
        @click="open = new Set()"
        ><ChevronsDownUp
      /></Button>
    </div>

    <div v-if="!rows.length" class="flex flex-col items-start gap-1.5 px-1.5 py-2 text-xs text-muted-foreground">
      <p>{{ query ? 'No file with this name.' : 'No files match.' }}</p>
      <button
        v-if="query"
        type="button"
        class="text-foreground underline decoration-muted-foreground/50 underline-offset-[3px] hover:decoration-foreground"
        @click="emit('searchCode')"
      >
        Search for it in the code
      </button>
    </div>
    <div class="relative" :style="{ height: `${rows.length * ROW}px` }">
      <div class="absolute inset-x-0" :style="{ top: `${first * ROW}px` }">
        <div
          v-for="row in shown"
          :key="row.path"
          :data-row="row.path"
          class="group relative flex h-7 items-center rounded-sm pr-1.5 hover:bg-accent"
          :class="isHere(row.path) ? 'bg-accent' : ''"
          :style="{ paddingLeft: `${(row.kind === 'folder' ? 4 : 24) + row.depth * step}px` }"
          @contextmenu="
            (e) => {
              if (row.kind !== 'folder') return
              e.preventDefault()
              emit('hideFolder', row.path)
            }
          "
        >
          <template v-if="guides">
            <span
              v-for="d in row.depth"
              :key="d"
              aria-hidden="true"
              class="absolute inset-y-0 w-px bg-border"
              :style="{ left: `${11 + (d - 1) * step}px` }"
            />
          </template>
          <button
            v-if="row.kind === 'folder'"
            type="button"
            class="mr-1 flex size-4 shrink-0 items-center justify-center text-muted-foreground"
            :aria-label="row.open ? 'Collapse' : 'Expand'"
            @click="toggle(row.path)"
          >
            <ChevronRight :size="12" class="transition-transform" :class="row.open ? 'rotate-90' : ''" />
          </button>
          <button
            type="button"
            class="flex h-full min-w-0 flex-1 items-center gap-1.5 text-left"
            :class="row.kind === 'folder' ? 'font-medium' : isHere(row.path) ? 'font-semibold' : ''"
            :title="row.path"
            :aria-current="isHere(row.path) ? 'true' : undefined"
            @click="pick(row, $event)"
          >
            <FileIcon :path="row.kind === 'folder' ? row.name : row.path" :folder="row.kind === 'folder'" />
            <span class="truncate">{{ row.name }}</span>
          </button>
          <button
            v-if="row.kind === 'folder'"
            type="button"
            class="hidden size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground group-hover:flex hover:text-foreground"
            title="Always hide this folder. Shift-click or right-click the folder does the same"
            aria-label="Hide folder"
            @click="emit('hideFolder', row.path)"
          >
            <EyeOff :size="13" />
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>
