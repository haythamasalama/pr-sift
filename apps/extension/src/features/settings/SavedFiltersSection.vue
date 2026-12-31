<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch, type Ref } from 'vue'
import { CircleAlert, Plus, Trash } from '@lucide/vue'
import { cleanSavedFilters, matcher, missingExamples, type SavedFilter } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Switch } from '@/components/ui/switch'
import CountBadge from '../../components/CountBadge.vue'
import type { Preset, PrFile } from '../../lib/types'
import PathChips from './PathChips.vue'
import { sectionElementId } from './sections'
import { useDraft } from './useDraft'

interface FilterDraft {
  key: number
  name: string
  include: string[]
  includeHidden: boolean
}

const model = defineModel<Preset[]>({ required: true })
const {
  files,
  active = true,
  loaded = true,
} = defineProps<{
  files?: PrFile[]
  /** Filters is the part on screen. */
  active?: boolean
  /** The stored filters are here, so none means none. */
  loaded?: boolean
}>()

let nextKey = 0
const blank = (): FilterDraft => ({ key: nextKey++, name: '', include: [], includeHidden: false })

// Filters saved by the old JSON editor were not checked, so a stored entry may miss a field.
const toDraft = (filter: Partial<Preset>): FilterDraft => ({
  ...blank(),
  name: typeof filter.name === 'string' ? filter.name : '',
  include: Array.isArray(filter.include) ? filter.include.filter((p) => typeof p === 'string') : [],
  includeHidden: filter.includeHidden === true,
})

let current: Ref<FilterDraft[]> | undefined

// Rows keep their keys when a stored value replaces the draft, so the field being typed in is not rebuilt and keeps focus.
const { draft, schedule, flush, save } = useDraft({
  source: () => model.value,
  commit: (value) => (model.value = value),
  toDraft: (filters) => filters.map((filter, i) => ({ ...toDraft(filter), key: current?.value[i]?.key ?? nextKey++ })),
  fromDraft: (drafts) => cleanSavedFilters(drafts.map(({ name, include, includeHidden }) => ({ name, include, includeHidden }))),
})
current = draft

const missing = computed(() => missingExamples(draft.value))
const parts = computed(() => missing.value.filter((example) => example.group === 'part'))

/** Why a filter is not shown in the review: it lacks a part, or another one has its name. */
const problems = computed(() => {
  const seen = new Set<string>()
  return draft.value.map((filter) => {
    const name = filter.name.trim().toLowerCase()
    if (name && seen.has(name)) return 'Another filter has this name'
    if (name) seen.add(name)
    return name && filter.include.length ? '' : 'Needs a name and a path'
  })
})

function count(filter: FilterDraft): number {
  const inFilter = matcher(filter.include)
  return filter.include.length ? files!.filter((f) => inFilter(f.filename)).length : 0
}

/** The one being edited, under the chips. */
const editing = shallowRef<number>()
const at = computed(() => draft.value.findIndex((filter) => filter.key === editing.value))
const edited = computed(() => draft.value[at.value])
const toggle = (filter: FilterDraft) => (editing.value = editing.value === filter.key ? undefined : filter.key)

/** The row of examples stands while there is no filter, and stays until Filters is left, so several go in one after the other. */
const offering = shallowRef(false)
const offered = computed(() => loaded && (offering.value || !draft.value.length) && !edited.value && parts.value.length > 0)
watch(
  () => active,
  () => (offering.value = false),
)

const menuOpen = shallowRef(false)
const nameField = useTemplateRef<HTMLInputElement>('nameField')
const addButton = useTemplateRef<{ $el: HTMLElement }>('addButton')

function put(filter: FilterDraft) {
  if (!draft.value.length) offering.value = true
  draft.value.push(filter)
}

async function add() {
  const filter = blank()
  put(filter)
  editing.value = filter.key
  await nextTick()
  nameField.value?.focus()
}

/** The menu hands focus back to its button as it closes. A new filter has it in its name by then. */
function afterMenu(event: Event) {
  if (!edited.value || edited.value.name || edited.value.include.length) return
  event.preventDefault()
  nameField.value?.focus()
}

function addExample(example: SavedFilter) {
  put(toDraft(example))
  save()
}

function setPaths(filter: FilterDraft, include: string[]) {
  filter.include = include
  save()
}

function remove(index: number) {
  if (draft.value.length === 1) offering.value = true
  draft.value.splice(index, 1)
  editing.value = undefined
  save()
  // The bin is gone with its filter, so the keyboard goes on from Add.
  addButton.value?.$el.focus()
}

function setIncludeHidden(filter: FilterDraft, value: boolean) {
  filter.includeHidden = value
  save()
}
</script>

<template>
  <div :id="sectionElementId('filters')" class="contents" data-section="filters">
    <div class="set-head">
      <h3 class="set-h" tabindex="-1">Saved filters</h3>
      <DropdownMenu v-model:open="menuOpen">
        <DropdownMenuTrigger as-child>
          <Button ref="addButton" variant="outline" class="set-b"><Plus /> Add</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent v-if="menuOpen" align="end" class="set-menu" @close-auto-focus="afterMenu">
          <DropdownMenuItem class="set-item" @select="add"><Plus /> New filter</DropdownMenuItem>
          <template v-if="missing.length">
            <hr />
            <div class="set-examples">
              <DropdownMenuItem
                v-for="example in missing"
                :key="example.name"
                class="set-chip"
                :aria-label="`Add the ${example.name} example`"
                @select="addExample(example)"
                >{{ example.name }}</DropdownMenuItem
              >
            </div>
          </template>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <div class="set-card set-card-pad">
      <div v-if="draft.length" class="set-chips">
        <Button
          v-for="(filter, index) in draft"
          :key="filter.key"
          variant="outline"
          class="set-chip set-chip-big"
          :data-filter="filter.key"
          :aria-pressed="editing === filter.key"
          :aria-expanded="editing === filter.key"
          @click="toggle(filter)"
        >
          <span class="set-chip-name" :data-name="filter.name.trim() || 'New filter'">{{ filter.name.trim() || 'New filter' }}</span>
          <CircleAlert
            v-if="problems[index] && editing !== filter.key"
            class="text-attention"
            :aria-label="problems[index]"
            :title="problems[index]"
          />
          <CountBadge v-else-if="files" class="set-n" :count="count(filter)" />
        </Button>
      </div>
      <div v-if="edited" :key="edited.key" class="set-edit" data-filter-editor>
        <div class="set-edit-line">
          <input
            ref="nameField"
            v-model="edited.name"
            type="text"
            class="set-field set-field-name"
            aria-label="Filter name"
            placeholder="Name"
            spellcheck="false"
            autocomplete="off"
            @input="schedule"
            @blur="flush"
          />
          <Button
            variant="ghost"
            class="set-b set-icon set-ghost"
            :aria-label="`Delete ${edited.name.trim() || 'this filter'}`"
            title="Delete filter"
            @click="remove(at)"
          >
            <Trash />
          </Button>
        </div>
        <PathChips
          :model-value="edited.include"
          :label="`Paths of ${edited.name.trim() || 'this filter'}`"
          add-label="Add a path"
          @update:model-value="(paths) => setPaths(edited!, paths)"
        />
        <p v-if="problems[at] === 'Another filter has this name'" class="set-warn"><CircleAlert />{{ problems[at] }}</p>
        <div class="set-edit-line">
          <div class="set-lab"><label :for="`saved-filter-hidden-${edited.key}`">Include hidden files</label></div>
          <Switch
            :id="`saved-filter-hidden-${edited.key}`"
            :model-value="edited.includeHidden"
            @update:model-value="(value) => setIncludeHidden(edited!, value)"
          />
        </div>
      </div>
      <div v-if="offered" class="set-chips set-offer">
        <span class="set-quiet">Add</span>
        <Button
          v-for="example in parts"
          :key="example.name"
          variant="outline"
          class="set-chip set-chip-big"
          :aria-label="`Add the ${example.name} example`"
          @click="addExample(example)"
        >
          <Plus /> {{ example.name }}
        </Button>
      </div>
    </div>
  </div>
</template>
