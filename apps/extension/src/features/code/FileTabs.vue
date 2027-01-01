<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import FileIcon from '../icons/FileIcon.vue'
import { useTabInView } from '../nav/useTabInView'
import type { Place } from './place'
import type { FileTab } from './useFileTabs'

/** The open files, in the header of the one on screen. The last one has nothing to go to, so it does not close. */
const { tabs, place, root } = defineProps<{ tabs: FileTab[]; place: Place; root: string }>()
const emit = defineEmits<{ pick: [tab: FileTab]; close: [tab: FileTab] }>()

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
    <div
      v-for="{ tab, name, where, on } in shown"
      :key="`${tab.kind}:${tab.path}`"
      class="group/file flex h-8 max-w-[220px] shrink-0 items-center rounded-lg pr-1.5"
      :class="on ? 'ps-chosen font-medium' : 'text-muted-foreground inset-ring inset-ring-border hover:bg-accent hover:text-foreground'"
      :data-on="on || undefined"
    >
      <button
        type="button"
        class="flex h-full min-w-0 items-center gap-1.5 rounded-lg pr-1 pl-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
        :title="tab.path || root"
        :aria-current="on ? 'page' : undefined"
        :data-kept="tab.kept || undefined"
        @click="emit('pick', tab)"
        @auxclick.middle.prevent="emit('close', tab)"
        @mousedown.middle.prevent
      >
        <FileIcon :path="tab.kind === 'folder' ? name : tab.path" :folder="tab.kind === 'folder'" />
        <span class="truncate" :class="tab.kept ? '' : 'pr-0.5 italic'">{{ name }}</span>
        <span v-if="where" class="truncate text-[11px] font-normal text-muted-foreground">{{ where }}</span>
      </button>
      <Button
        v-if="tabs.length > 1"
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
  </nav>
</template>
