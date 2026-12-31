<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import {
  CheckCheck,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  EyeOff,
  FileText,
  Folder,
  History,
  Pencil,
  RotateCcw,
  Undo2,
} from '@lucide/vue'
import { FOLDER_CHIP, NOTES_CHIP, type ScopeItem } from '@pr-sift/core'
import { CHIP, CHIP_ON, ROW, TOOL, TOOL_ICON, TRACK, TRACK_ITEM } from '@/components/controls'
import CountBadge from '@/components/CountBadge.vue'
import DiffSplitIcon from '@/components/DiffSplitIcon.vue'
import DiffUnifiedIcon from '@/components/DiffUnifiedIcon.vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { isHideGesture } from '@/lib/hideGesture'
import type { DiffMode, ExtChip, PrFile, Preset } from '../../lib/types'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import AddType from './AddType.vue'
import SaveView from './SaveView.vue'
import TypeChip from './TypeChip.vue'
import { presetTitle } from './presetTitle'

/**
 * The filters of a review on one line: your saved filters, then what the chosen one holds, and how the files show on the
 * right. What an icon already says has its words in the tooltip. Too many to fit take a second line, and nothing is cut.
 */
const {
  chips,
  viewPatterns = [],
  presets = [],
  presetCounts,
  activePreset = '',
  hiddenPresets = [],
  quick = [],
  quickSelected = [],
  filtersActive,
} = defineProps<{
  chips: ExtChip[]
  presets?: Preset[]
  /** How many files each saved filter holds, and all of them under ''. */
  presetCounts?: ReadonlyMap<string, number>
  activePreset?: string
  hiddenPresets?: string[]
  splitDisabled?: boolean
  listedCount: number
  viewedInView: PrFile[]
  hiddenCount: number
  filtersActive: boolean
  viewPatterns?: string[]
  /** Files by what they are for: tests, docs, config... */
  quick?: ScopeItem[]
  quickSelected?: string[]
}>()
const reviewMode = defineModel<boolean>('reviewMode', { required: true })
const showHidden = defineModel<boolean>('showHidden', { required: true })
const diffMode = defineModel<DiffMode>('diffMode', { required: true })

const DIFF_MODES = [
  { value: 'unified', label: 'Unified', title: 'Unified diff', icon: DiffUnifiedIcon },
  { value: 'split', label: 'Split', title: 'Split diff', icon: DiffSplitIcon },
] as const

const emit = defineEmits<{
  toggleExtension: [ext: string, hide: boolean]
  resetFilters: []
  addExtension: [ext: string]
  removeExtension: [ext: string]
  markListed: []
  unmarkViewed: []
  unmarkFile: [file: PrFile]
  clearAll: []
  saveView: [name: string]
  selectPreset: [name: string]
  hidePreset: [name: string]
  expandFiles: [open: boolean]
  toggleQuick: [key: string]
}>()

const SAVED = [TRACK_ITEM, 'h-[22px] gap-1.5 pr-[5px] pl-[7px] text-[11px]']
/** A name keeps the room its bold form takes, so choosing one does not push the rest. */
const NAME =
  'inline-grid after:invisible after:h-0 after:overflow-hidden after:font-medium after:content-[attr(data-name)] after:pointer-events-none'
/** A tool whose words are in its tooltip. */
const ICON_TOOL = [TOOL, 'px-[7px]']

const openSettings = useSettingsOpener()

const types = computed(() => chips.filter((c) => !c.ext.includes(':')))
// Folder filters are something you chose, so they sit with the saved filters.
const changes = computed(() => chips.filter((c) => c.ext.includes(':') && !c.ext.startsWith(FOLDER_CHIP) && c.ext !== NOTES_CHIP))
// Your notes keep one place beside the saved filters, whichever of those is chosen.
const notes = computed(() => chips.find((c) => c.ext === NOTES_CHIP))
const folders = computed(() => chips.filter((c) => c.ext.startsWith(FOLDER_CHIP)))
const chosenFolders = computed(() => folders.value.filter((c) => c.state !== 'exclude'))
// Folders you always hide are in every review, so they fold into one quiet button, and only when this one holds some.
const hiddenFolders = computed(() => folders.value.filter((c) => c.state === 'exclude').sort((a, b) => b.count - a.count))
const hiddenHere = computed(() => hiddenFolders.value.filter((c) => c.count).length)

// The most common types show, as many as leave everything on one line, and the rest wait behind More. One in use never does.
const TYPE_LIMIT = 5
const TYPE_LEAST = 1
const typeLimit = shallowRef(TYPE_LIMIT)
const shownTypes = computed(() => types.value.filter((c, i) => i < typeLimit.value || c.state || c.custom))
const foldedTypes = computed(() => types.value.filter((c) => !shownTypes.value.includes(c)))
// A saved filter by the same name already does it.
const extra = computed(() => {
  const saved = new Set(presets.map((p) => p.name.trim().toLowerCase()))
  return quick.filter((q) => !saved.has(q.label.toLowerCase()))
})
const shownExtra = computed(() => extra.value.filter((q) => quickSelected.includes(q.key)))
const foldedExtra = computed(() => extra.value.filter((q) => !quickSelected.includes(q.key)))
const folded = computed(() => foldedTypes.value.length + foldedExtra.value.length)

const bar = useTemplateRef<HTMLElement>('bar')
/** One line of buttons is 28 px high. */
const inOneRow = () => !bar.value || bar.value.clientHeight < 50
let fitting = 0
/** Folds types away one at a time until the bar is one line. When that can't be, it takes two and shows them all. */
async function fit() {
  const turn = ++fitting
  typeLimit.value = TYPE_LIMIT
  await nextTick()
  if (inOneRow()) return
  for (let limit = Math.min(TYPE_LIMIT, types.value.length) - 1; limit >= TYPE_LEAST; limit--) {
    if (turn !== fitting) return
    typeLimit.value = limit
    await nextTick()
    if (inOneRow()) return
  }
  if (turn === fitting) typeLimit.value = TYPE_LIMIT
}

const { width } = useElementSize(bar)
watch(
  [
    width,
    () => chips.map((c) => `${c.ext}${c.state}${c.count}`).join(),
    () => presets.length,
    () => filtersActive,
    () => quickSelected.length,
  ],
  fit,
  { flush: 'post' },
)

const confirmClear = shallowRef(false)
const baseName = (path: string) => path.split('/').pop() ?? path
const folderOf = (path: string) => path.split('/').slice(0, -1).join('/')

function clearAll(e: Event) {
  if (!confirmClear.value) {
    e.preventDefault()
    confirmClear.value = true
    setTimeout(() => (confirmClear.value = false), 3000)
    return
  }
  confirmClear.value = false
  emit('clearAll')
}
</script>

<template>
  <div ref="bar" class="flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 border-b px-3 py-[7px]">
    <!-- What you press comes first and what it changes comes after it, so nothing moves under the pointer. -->
    <div class="flex min-h-7 min-w-0 flex-[1_1_26rem] flex-wrap items-center gap-x-1 gap-y-1.5">
      <template v-if="presets.length">
        <div role="group" aria-label="Saved filters" :class="[TRACK, 'inline-flex max-w-full overflow-x-auto [scrollbar-width:none]']">
          <Button
            variant="ghost"
            size="xs"
            :aria-pressed="!activePreset"
            :class="SAVED"
            title="Show every file"
            @click="activePreset && emit('selectPreset', activePreset)"
          >
            <span :class="NAME" data-name="All">All</span>{{ ' '
            }}<CountBadge v-if="presetCounts" :count="presetCounts.get('') ?? 0" :on="!activePreset" />
          </Button>
          <Button
            v-for="p in presets"
            :key="p.name"
            variant="ghost"
            size="xs"
            :aria-pressed="p.name === activePreset"
            :class="SAVED"
            :title="presetTitle(hiddenPresets.includes(p.name))"
            @click="(e: MouseEvent) => (isHideGesture(e) ? emit('hidePreset', p.name) : emit('selectPreset', p.name))"
            @contextmenu.prevent="emit('hidePreset', p.name)"
          >
            <EyeOff v-if="hiddenPresets.includes(p.name)" class="size-3 text-destructive" aria-hidden="true" />
            <span :class="[NAME, hiddenPresets.includes(p.name) ? 'text-destructive line-through' : '']" :data-name="p.name">{{
              p.name
            }}</span>
            {{ ' ' }}<CountBadge v-if="presetCounts" :count="presetCounts.get(p.name) ?? 0" :on="p.name === activePreset" />
          </Button>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          :class="TOOL_ICON"
          title="Edit saved filters"
          aria-label="Edit saved filters"
          @click="openSettings('filters')"
          ><Pencil
        /></Button>
      </template>
      <TypeChip v-if="notes" :chip="notes" @toggle="(hide) => emit('toggleExtension', notes!.ext, hide)" />
      <Separator v-if="presets.length || notes" orientation="vertical" class="mx-0.5 h-4 data-[orientation=vertical]:self-center" />
      <TypeChip
        v-for="c in shownTypes"
        :key="c.ext"
        :chip="c"
        guide="type"
        @toggle="(hide) => emit('toggleExtension', c.ext, hide)"
        @remove="emit('removeExtension', c.ext)"
      />
      <Button
        v-for="q in shownExtra"
        :key="q.key"
        variant="outline"
        size="xs"
        aria-pressed="true"
        title="Showing only these files. Click to undo"
        :class="[CHIP, CHIP_ON]"
        @click="emit('toggleQuick', q.key)"
      >
        {{ q.label }} <CountBadge :count="q.count" hued />
      </Button>
      <Popover v-if="folded">
        <PopoverTrigger as-child>
          <Button variant="outline" size="xs" :class="[CHIP, 'gap-1 [&_svg:not([class*=size-])]:size-3.5']" title="More types and filters">
            More <CountBadge :count="folded" /> <ChevronDown />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" class="max-h-[min(28rem,70vh)] w-80 gap-4 overflow-y-auto p-4">
          <section v-if="foldedTypes.length" class="flex flex-col gap-2">
            <h3 class="text-xs text-muted-foreground">More types</h3>
            <div class="flex flex-wrap gap-1.5">
              <TypeChip v-for="c in foldedTypes" :key="c.ext" :chip="c" @toggle="(hide) => emit('toggleExtension', c.ext, hide)" />
            </div>
          </section>
          <section v-if="foldedExtra.length" class="flex flex-col gap-2">
            <h3 class="text-xs text-muted-foreground">Also here</h3>
            <div class="flex flex-wrap gap-1.5">
              <Button
                v-for="q in foldedExtra"
                :key="q.key"
                variant="outline"
                size="xs"
                aria-pressed="false"
                :title="`Show only ${q.label} files`"
                :class="CHIP"
                @click="emit('toggleQuick', q.key)"
              >
                {{ q.label }} <CountBadge :count="q.count" />
              </Button>
            </div>
          </section>
        </PopoverContent>
      </Popover>
      <AddType @add="emit('addExtension', $event)" />

      <template v-if="changes.length">
        <Separator orientation="vertical" class="mx-0.5 h-4 data-[orientation=vertical]:self-center" />
        <TypeChip v-for="c in changes" :key="c.ext" :chip="c" @toggle="(hide) => emit('toggleExtension', c.ext, hide)" />
      </template>

      <Separator
        v-if="chosenFolders.length || hiddenHere"
        orientation="vertical"
        class="mx-0.5 h-4 data-[orientation=vertical]:self-center"
      />
      <TypeChip v-for="c in chosenFolders" :key="c.ext" :chip="c" @toggle="(hide) => emit('toggleExtension', c.ext, hide)" />
      <Popover v-if="hiddenHere">
        <PopoverTrigger as-child>
          <Button variant="ghost" size="xs" :class="TOOL" title="Folders you always hide. Click to show one again">
            <EyeOff /> Hidden folders <CountBadge :count="hiddenHere" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" class="max-h-[min(28rem,70vh)] w-72 gap-1 overflow-y-auto p-2">
          <h3 class="px-2 py-1 text-xs text-muted-foreground">Always hidden, with their files here</h3>
          <button
            v-for="c in hiddenFolders"
            :key="c.ext"
            type="button"
            :class="[ROW, 'group/row h-8 gap-2 px-2 text-[13px]']"
            :title="`Show ${c.label} again`"
            @click="emit('toggleExtension', c.ext, false)"
          >
            <Folder class="size-4 shrink-0 text-muted-foreground" />
            <span class="min-w-0 flex-1 truncate">{{ c.label }}</span>
            <Eye
              class="size-3.5 shrink-0 text-muted-foreground opacity-0 group-hover/row:opacity-100 group-focus-visible/row:opacity-100"
            />
            <CountBadge :count="c.count" />
          </button>
        </PopoverContent>
      </Popover>
      <!-- Last in the row, and its place is kept while it is away, so showing it never moves or folds the chip that was just clicked. -->
      <div class="flex h-7 min-w-14 items-center" data-filters-reset>
        <template v-if="filtersActive">
          <Button
            variant="ghost"
            size="xs"
            :class="ICON_TOOL"
            title="Reset: clear every filter and go back to the defaults"
            @click="emit('resetFilters')"
          >
            <RotateCcw /><span class="sr-only">Reset</span>
          </Button>
          <SaveView v-if="viewPatterns.length" :patterns="viewPatterns" @save="emit('saveView', $event)" />
        </template>
      </div>
    </div>

    <div class="ml-auto flex flex-wrap items-center justify-end gap-x-0.5 gap-y-1.5">
      <Button
        variant="ghost"
        size="icon-xs"
        :class="TOOL_ICON"
        title="Expand all files"
        aria-label="Expand all files"
        @click="emit('expandFiles', true)"
        ><ChevronsUpDown
      /></Button>
      <Button
        variant="ghost"
        size="icon-xs"
        :class="TOOL_ICON"
        title="Collapse all files"
        aria-label="Collapse all files"
        @click="emit('expandFiles', false)"
        ><ChevronsDownUp
      /></Button>
      <ToggleGroup
        v-if="!splitDisabled"
        type="single"
        :spacing="0.5"
        :class="[TRACK, 'mx-1.5']"
        :model-value="diffMode"
        aria-label="Diff display"
        @update:model-value="(v) => v && (diffMode = v as DiffMode)"
      >
        <ToggleGroupItem
          v-for="m in DIFF_MODES"
          :key="m.value"
          :value="m.value"
          :class="[TRACK_ITEM, 'w-8 px-0']"
          :title="m.title"
          :aria-label="m.label"
          ><component :is="m.icon"
        /></ToggleGroupItem>
      </ToggleGroup>
      <Button
        v-if="hiddenCount || showHidden"
        variant="ghost"
        size="xs"
        :class="ICON_TOOL"
        :aria-pressed="showHidden"
        :title="
          showHidden
            ? 'Hide the files your rules hide again'
            : 'Files hidden by your rules (lock files, minified files…). Click to show them'
        "
        @click="showHidden = !showHidden"
      >
        <Eye v-if="showHidden" /><EyeOff v-else />
        <span class="sr-only">{{ showHidden ? 'Showing hidden files' : 'Hidden files' }}</span>
        <CountBadge :count="hiddenCount" :on="showHidden" />
      </Button>
      <Toggle
        v-model="reviewMode"
        size="sm"
        :class="[
          ICON_TOOL,
          'min-w-0 data-[state=off]:text-foreground data-[state=on]:text-foreground data-[state=on]:[&_svg]:text-success-fg',
        ]"
        title="Hide viewed: files disappear from the list and the tree as soon as you mark them viewed"
      >
        <CheckCheck /><span class="sr-only">Hide viewed</span>
      </Toggle>
      <!-- The viewed list only matters while viewed files are hidden: it is the way back to one. -->
      <DropdownMenu v-if="reviewMode" @update:open="(open) => !open && (confirmClear = false)">
        <DropdownMenuTrigger as-child>
          <Button variant="ghost" size="xs" :class="ICON_TOOL" title="Viewed files: mark all, restore one, restore all, or clear">
            <History /><span class="sr-only">Viewed</span> <CountBadge :count="viewedInView.length" /><ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-80">
          <DropdownMenuGroup>
            <DropdownMenuItem :disabled="!listedCount" @select="emit('markListed')">
              <CheckCheck /> Mark all in view as viewed
              <CountBadge :count="listedCount" class="ml-auto" />
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Restore a file</DropdownMenuLabel>
            <div v-if="viewedInView.length" class="max-h-64 overflow-y-auto">
              <DropdownMenuItem v-for="f in viewedInView" :key="f.filename" :title="f.filename" @select="emit('unmarkFile', f)">
                <FileText />
                <span class="max-w-[65%] shrink-0 truncate">{{ baseName(f.filename) }}</span>
                <DropdownMenuShortcut class="min-w-0 truncate tracking-normal" dir="rtl">{{ folderOf(f.filename) }}</DropdownMenuShortcut>
              </DropdownMenuItem>
            </div>
            <DropdownMenuItem v-else disabled>No viewed files</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              :disabled="!viewedInView.length"
              title="Unmark every viewed file in the current view"
              @select="emit('unmarkViewed')"
            >
              <Undo2 /> Restore all in view
              <CountBadge :count="viewedInView.length" class="ml-auto" />
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem variant="destructive" title="Remove every viewed mark in this pull request" @select="clearAll">
              <RotateCcw /> {{ confirmClear ? 'Click again to confirm' : 'Clear all in PR' }}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
</template>
