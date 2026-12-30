<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, type Ref } from 'vue'
import { ChevronRight, Plus, Trash2, TriangleAlert } from '@lucide/vue'
import { cleanSavedFilters, matcher, missingExamples, splitLines, type SavedFilter } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { Preset, PrFile } from '../../lib/types'
import SettingsGroup from './SettingsGroup.vue'
import { useDraft } from './useDraft'

interface FilterDraft {
  key: number
  name: string
  patterns: string
  includeHidden: boolean
}

const model = defineModel<Preset[]>({ required: true })
const { files } = defineProps<{ files?: PrFile[] }>()

let nextKey = 0
const blank = (): FilterDraft => ({ key: nextKey++, name: '', patterns: '', includeHidden: false })

// Filters saved by the old JSON editor were not checked, so a stored entry may miss a field.
const toDraft = (filter: Partial<Preset>): FilterDraft => ({
  ...blank(),
  name: typeof filter.name === 'string' ? filter.name : '',
  patterns: Array.isArray(filter.include) ? filter.include.filter((p) => typeof p === 'string').join('\n') : '',
  includeHidden: filter.includeHidden === true,
})

const toFilter = (draft: FilterDraft): SavedFilter => ({
  name: draft.name,
  include: splitLines(draft.patterns),
  includeHidden: draft.includeHidden,
})

let current: Ref<FilterDraft[]> | undefined

// Rows keep their keys when a stored value replaces the draft, so the field being typed in is not rebuilt and keeps focus.
const { draft, schedule, flush, save } = useDraft({
  source: () => model.value,
  commit: (value) => (model.value = value),
  toDraft: (filters) => filters.map((filter, i) => ({ ...toDraft(filter), key: current?.value[i]?.key ?? nextKey++ })),
  fromDraft: (drafts) => cleanSavedFilters(drafts.map(toFilter)),
})
current = draft

const EXAMPLE_GROUPS = [
  { id: 'part', label: 'By part' },
  { id: 'language', label: 'By language' },
] as const

const examples = computed(() => {
  const missing = missingExamples(draft.value)
  return EXAMPLE_GROUPS.map((group) => ({ ...group, filters: missing.filter((example) => example.group === group.id) })).filter(
    (group) => group.filters.length,
  )
})
const root = useTemplateRef<InstanceType<typeof SettingsGroup>>('root')

const problems = computed(() => {
  const seen = new Set<string>()
  return draft.value.map((filter) => {
    const name = filter.name.trim().toLowerCase()
    if (!name || !splitLines(filter.patterns).length) return 'Needs a name and at least one path to show in the review.'
    if (seen.has(name)) return 'Another filter already uses this name, so this one is not shown.'
    seen.add(name)
    return ''
  })
})

function matches(filter: FilterDraft): string {
  const patterns = splitLines(filter.patterns)
  if (!files || !patterns.length) return ''
  const inFilter = matcher(patterns)
  const count = files.filter((f) => inFilter(f.filename)).length
  return `Matches ${count} file${count === 1 ? '' : 's'} in this pull request`
}

/** The one being edited. The rest are one line each, so the whole list is in view. */
const editing = shallowRef<number>()
const toggle = (filter: FilterDraft) => (editing.value = editing.value === filter.key ? undefined : filter.key)

async function add() {
  const filter = blank()
  draft.value.push(filter)
  editing.value = filter.key
  await nextTick()
  const section = root.value?.$el as HTMLElement | undefined
  section?.querySelector<HTMLInputElement>(`[data-filter="${filter.key}"] input`)?.focus()
}

function addExample(example: SavedFilter) {
  draft.value.push(toDraft(example))
  save()
}

function remove(index: number) {
  draft.value.splice(index, 1)
  save()
}

function setIncludeHidden(filter: FilterDraft, value: boolean) {
  filter.includeHidden = value
  save()
}
</script>

<template>
  <SettingsGroup
    id="filters"
    ref="root"
    title="Saved filters"
    description="Buttons in the review’s top bar. One click lists only their files."
  >
    <ul v-if="draft.length" class="flex flex-col divide-y overflow-hidden rounded-lg border">
      <li v-for="(filter, index) in draft" :key="filter.key" :data-filter="filter.key">
        <div class="relative flex h-10 items-center gap-2.5 pr-1.5 pl-3 text-[13px] hover:bg-accent">
          <button
            type="button"
            class="absolute inset-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            :aria-label="`Edit ${filter.name.trim() || `filter ${index + 1}`}`"
            :aria-expanded="editing === filter.key"
            @click="toggle(filter)"
          />
          <ChevronRight
            class="size-3.5 shrink-0 text-muted-foreground transition-transform"
            :class="editing === filter.key ? 'rotate-90' : ''"
          />
          <span class="max-w-[60%] shrink-0 truncate font-medium">{{ filter.name.trim() || 'New filter' }}</span>
          <span class="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">{{
            editing === filter.key ? '' : splitLines(filter.patterns).join('  ')
          }}</span>
          <TriangleAlert
            v-if="problems[index] && editing !== filter.key"
            class="size-3.5 shrink-0 text-attention"
            :aria-label="problems[index]"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            class="relative shrink-0 text-muted-foreground hover:bg-foreground/6"
            :aria-label="`Delete ${filter.name.trim() || `filter ${index + 1}`}`"
            title="Delete filter"
            @click="remove(index)"
          >
            <Trash2 class="size-3.5" />
          </Button>
        </div>
        <div v-if="editing === filter.key" class="flex flex-col gap-2 px-3 pt-1 pb-3">
          <Input
            v-model="filter.name"
            :aria-label="`Name of filter ${index + 1}`"
            placeholder="Name, such as Backend"
            class="h-8 text-[13px] md:text-[13px]"
            @input="schedule"
            @blur="flush"
          />
          <Textarea
            v-model="filter.patterns"
            :aria-label="`Paths for ${filter.name.trim() || `filter ${index + 1}`}`"
            rows="3"
            spellcheck="false"
            placeholder="src/**"
            class="min-h-16 font-mono text-xs md:text-xs"
            @input="schedule"
            @blur="flush"
          />
          <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <p class="text-xs text-muted-foreground">{{ problems[index] || matches(filter) }}</p>
            <div class="flex items-center gap-2">
              <Switch
                :id="`saved-filter-hidden-${filter.key}`"
                size="sm"
                :model-value="filter.includeHidden"
                @update:model-value="(value) => setIncludeHidden(filter, value)"
              />
              <FieldLabel :for="`saved-filter-hidden-${filter.key}`" class="text-xs font-normal">Include hidden files</FieldLabel>
            </div>
          </div>
        </div>
      </li>
    </ul>
    <div class="flex flex-col items-start gap-2.5">
      <p v-if="!draft.length" class="text-xs text-muted-foreground">
        No saved filters yet. Start from an example, or press Save view in the review.
      </p>
      <Button variant="outline" size="sm" @click="add"><Plus /> Add filter</Button>
      <div v-for="group in examples" :key="group.id" class="flex items-start">
        <span class="w-19 shrink-0 text-xs leading-6 text-muted-foreground">{{ group.label }}</span>
        <div class="flex flex-wrap gap-y-1">
          <Button
            v-for="example in group.filters"
            :key="example.name"
            variant="ghost"
            size="xs"
            class="px-1.5"
            :title="example.include.join('  ')"
            :aria-label="`Add the ${example.name} example`"
            @click="addExample(example)"
          >
            <Plus /> {{ example.name }}
          </Button>
        </div>
      </div>
    </div>
  </SettingsGroup>
</template>
