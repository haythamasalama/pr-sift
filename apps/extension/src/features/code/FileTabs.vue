<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { PanelLeft, PanelRight, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu'
import FileIcon from '../icons/FileIcon.vue'
import type { Side } from '../nav/halves'
import { useTabInView } from '../nav/useTabInView'
import type { Place } from './place'
import type { FileTab } from './useFileTabs'

/** The open files, in the header of the one on screen. The last one has nothing to go to, so it does not close. */
const {
  tabs,
  place,
  root,
  side,
  inUse = true,
  splits = false,
  dropAt,
} = defineProps<{
  tabs: readonly FileTab[]
  place: Place
  root: string
  /** The half it is in, while there are two. */
  side?: Side
  inUse?: boolean
  splits?: boolean
  /** A dragged tab would stand before this one. */
  dropAt?: number
}>()
const emit = defineEmits<{
  pick: [tab: FileTab]
  close: [tab: FileTab]
  grab: [event: PointerEvent, tab: FileTab]
  split: [tab: FileTab, side: Side]
  move: [tab: FileTab]
}>()

const closes = computed(() => tabs.length > 1 || !!side)

const CLOSE_KEYS = /Mac|iP/.test(navigator.platform) ? '⌥W' : 'Alt+W'

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)
const folderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))

const shown = computed(() =>
  tabs.map((tab) => {
    const name = nameOf(tab.path) || root
    // Two files with one name say which folder they are in, and the whole way to it when that is the same too.
    const twins = tabs.filter((other) => other !== tab && (nameOf(other.path) || root) === name)
    const folder = folderOf(tab.path)
    const near = nameOf(folder)
    const where = !twins.length ? '' : twins.some((other) => nameOf(folderOf(other.path)) === near) ? folder : near
    return { tab, name, where, on: tab.kind === place.kind && tab.path === place.path }
  }),
)

const row = useTemplateRef<HTMLElement>('row')
const { width } = useElementSize(row)
/** Which ends of the row have more behind them. */
const more = shallowRef({ before: false, after: false })
function measure() {
  const el = row.value
  if (el) more.value = { before: el.scrollLeft > 1, after: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 }
}
onMounted(() => void nextTick(measure))
watch([width, shown], measure, { flush: 'post' })
useTabInView(row, () => [shown.value, width.value])

/** A mouse wheel only goes up and down. */
function onWheel(event: WheelEvent) {
  const el = row.value
  if (!el || el.scrollWidth <= el.clientWidth || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
  event.preventDefault()
  el.scrollLeft += event.deltaY
}
</script>

<template>
  <nav
    ref="row"
    aria-label="Open files"
    class="-ml-2 flex min-w-0 gap-1.5 overflow-x-auto overflow-y-hidden text-[13px] [scrollbar-width:none]"
    :class="[more.before ? 'mask-l-from-[calc(100%-20px)]' : '', more.after ? 'mask-r-from-[calc(100%-20px)]' : '']"
    @scroll.passive="measure"
    @wheel="onWheel"
  >
    <ContextMenu v-for="({ tab, name, where, on }, i) in shown" :key="`${tab.kind}:${tab.path}`">
      <ContextMenuTrigger as-child :disabled="!splits && !closes">
        <div
          class="group/file relative flex h-8 max-w-[220px] shrink-0 items-center rounded-lg pr-1.5"
          :class="
            on
              ? ['ps-chosen', inUse ? 'font-medium' : 'text-muted-foreground']
              : 'text-muted-foreground inset-ring inset-ring-border hover:bg-accent hover:text-foreground'
          "
          :data-on="on || undefined"
        >
          <span
            v-if="dropAt === i || (dropAt === shown.length && i === shown.length - 1)"
            data-drop-line
            aria-hidden="true"
            class="absolute inset-y-1 w-0.5 rounded-full bg-foreground/60"
            :class="dropAt === i ? (i ? '-left-1' : 'left-0') : 'right-0'"
          />
          <button
            type="button"
            class="flex h-full min-w-0 items-center gap-1.5 rounded-lg pr-1 pl-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            :title="tab.path || root"
            :aria-current="on ? 'page' : undefined"
            :data-kept="tab.kept || undefined"
            @click="emit('pick', tab)"
            @pointerdown="emit('grab', $event, tab)"
            @auxclick.middle.prevent="emit('close', tab)"
            @mousedown.middle.prevent
          >
            <FileIcon :path="tab.kind === 'folder' ? name : tab.path" :folder="tab.kind === 'folder'" />
            <span class="truncate" :class="tab.kept ? '' : 'pr-0.5 italic'">{{ name }}</span>
            <span v-if="where" class="truncate text-[11px] font-normal text-muted-foreground">{{ where }}</span>
          </button>
          <Button
            v-if="closes"
            variant="ghost"
            size="icon-xs"
            class="size-5 shrink-0 text-muted-foreground hover:bg-foreground/10"
            :class="on ? '' : 'opacity-60 group-hover/file:opacity-100 focus-visible:opacity-100'"
            :aria-label="`Close ${name}`"
            :title="on ? `Close tab  ${CLOSE_KEYS}` : 'Close tab'"
            @click="emit('close', tab)"
            ><X class="size-3"
          /></Button>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent class="w-44">
        <ContextMenuItem v-if="side" @select="emit('move', tab)"
          ><component :is="side === 'left' ? PanelRight : PanelLeft" class="text-muted-foreground" />Move
          {{ side === 'left' ? 'right' : 'left' }}</ContextMenuItem
        >
        <template v-else-if="splits">
          <ContextMenuItem @select="emit('split', tab, 'right')"><PanelRight class="text-muted-foreground" />Split right</ContextMenuItem>
          <ContextMenuItem @select="emit('split', tab, 'left')"><PanelLeft class="text-muted-foreground" />Split left</ContextMenuItem>
        </template>
        <ContextMenuItem v-if="closes" @select="emit('close', tab)"><X class="text-muted-foreground" />Close</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  </nav>
</template>
