<script setup lang="ts">
import { computed } from 'vue'
import { EyeOff, ListFilter } from '@lucide/vue'
import { FOLDER_CHIP, type ScopeItem } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { CHIP, CHIP_HIDDEN, CHIP_ON, TOOL } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { isHideGesture } from '@/lib/hideGesture'
import type { ExtChip, Preset } from '../../lib/types'
import AddType from '../filters/AddType.vue'
import SaveView from '../filters/SaveView.vue'
import TypeChip from '../filters/TypeChip.vue'
import { presetTitle } from '../filters/presetTitle'

/** Reading code, a filter is needed now and then, so all of them wait behind one button. */
const {
  chips,
  presets = [],
  activePreset = '',
  hiddenPresets = [],
  quick = [],
  quickSelected = [],
  viewPatterns = [],
} = defineProps<{
  chips: ExtChip[]
  presets?: Preset[]
  activePreset?: string
  hiddenPresets?: string[]
  /** Files by what they are for. */
  quick?: ScopeItem[]
  quickSelected?: string[]
  viewPatterns?: string[]
  active: boolean
  /** How many files are left, and how many there are. */
  listed: number
  total: number
}>()
const emit = defineEmits<{
  toggleType: [ext: string, hide: boolean]
  addType: [ext: string]
  removeType: [ext: string]
  selectPreset: [name: string]
  hidePreset: [name: string]
  toggleQuick: [key: string]
  saveView: [name: string]
  reset: []
}>()

const types = computed(() => chips.filter((c) => !c.ext.includes(':')))
/** How many choices are on. What is always hidden is a rule, not a choice of now. */
const chosen = computed(() => chips.filter((c) => c.state === 'include').length + quickSelected.length + (activePreset ? 1 : 0))
const folders = computed(() => chips.filter((c) => c.ext.startsWith(FOLDER_CHIP)))
// Config and CI matter in a change. A saved filter by the same name already does the rest.
const purposes = computed(() => {
  const saved = new Set(presets.map((p) => p.name.trim().toLowerCase()))
  return quick.filter((q) => !['cat:config', 'cat:ci'].includes(q.key) && !saved.has(q.label.toLowerCase()))
})
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="ghost" size="xs" :class="[TOOL, active ? 'text-foreground' : '']" :aria-label="active ? 'Filter, on' : undefined">
        <ListFilter /> Filter
        <CountBadge v-if="chosen" :count="chosen" on />
        <span v-else-if="active" aria-hidden="true" class="size-[7px] rounded-full bg-foreground" />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" class="max-h-[min(34rem,75vh)] w-[372px] gap-4 overflow-y-auto rounded-xl p-4">
      <section class="flex flex-col gap-2">
        <h3 class="text-xs text-muted-foreground">File types</h3>
        <div class="flex flex-wrap items-center gap-1.5">
          <TypeChip
            v-for="c in types"
            :key="c.ext"
            :chip="c"
            @toggle="(hide) => emit('toggleType', c.ext, hide)"
            @remove="emit('removeType', c.ext)"
          />
          <AddType @add="emit('addType', $event)" />
        </div>
      </section>
      <section v-if="presets.length || purposes.length" class="flex flex-col gap-2">
        <h3 class="text-xs text-muted-foreground">Saved</h3>
        <div class="flex flex-wrap gap-1.5">
          <Button
            v-for="p in presets"
            :key="p.name"
            size="xs"
            variant="outline"
            :aria-pressed="p.name === activePreset"
            :class="[CHIP, hiddenPresets.includes(p.name) ? CHIP_HIDDEN : p.name === activePreset ? CHIP_ON : '']"
            :title="presetTitle(hiddenPresets.includes(p.name))"
            @click="(e: MouseEvent) => (isHideGesture(e) ? emit('hidePreset', p.name) : emit('selectPreset', p.name))"
            @contextmenu.prevent="emit('hidePreset', p.name)"
          >
            <EyeOff v-if="hiddenPresets.includes(p.name)" class="size-3" aria-hidden="true" />
            <span :class="hiddenPresets.includes(p.name) ? 'line-through' : ''">{{ p.name }}</span>
          </Button>
          <Button
            v-for="q in purposes"
            :key="q.key"
            size="xs"
            variant="outline"
            :aria-pressed="quickSelected.includes(q.key)"
            :class="[CHIP, quickSelected.includes(q.key) ? CHIP_ON : '']"
            :title="quickSelected.includes(q.key) ? 'Showing only these files. Click to undo' : `Show only ${q.label} files`"
            @click="emit('toggleQuick', q.key)"
          >
            {{ q.label }} <CountBadge :count="q.count" :hued="quickSelected.includes(q.key)" />
          </Button>
        </div>
      </section>
      <section v-if="folders.length" class="flex flex-col gap-2">
        <h3 class="text-xs text-muted-foreground">Folders</h3>
        <div class="flex flex-wrap gap-1.5">
          <TypeChip v-for="c in folders" :key="c.ext" :chip="c" @toggle="(hide) => emit('toggleType', c.ext, hide)" />
        </div>
      </section>
      <div v-if="active" class="-mb-1 -ml-[9px] flex items-center gap-1">
        <Button variant="ghost" size="xs" :class="[TOOL, 'text-foreground']" @click="emit('reset')">Reset filters</Button>
        <SaveView v-if="viewPatterns.length" :patterns="viewPatterns" @save="emit('saveView', $event)" />
        <span class="ml-auto text-xs text-muted-foreground tabular-nums"
          >{{ listed.toLocaleString() }} of {{ total.toLocaleString() }} files</span
        >
      </div>
    </PopoverContent>
  </Popover>
</template>
