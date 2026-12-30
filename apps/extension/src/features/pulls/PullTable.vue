<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight, Minus, Check } from '@lucide/vue'
import { canActOnPull, type PullGroup, type PullItem, type PullScope } from '@pr-sift/core'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { usePullList } from './context'
import { TICK } from './controls'
import { TONE_DOT } from './tones'
import OwnerIcon from './OwnerIcon.vue'
import PullRow from './PullRow.vue'

export interface TableGroup extends PullGroup {
  foldKey: string
}
export interface TableSection {
  title: string
  count: number
  groups: TableGroup[]
}

// `limit` is how many rows to draw for now: the first screen shows at once and the rest follows when the page is idle.
const { sections, scope, limit } = defineProps<{ sections: TableSection[]; scope: PullScope; limit: number }>()
const emit = defineEmits<{ fold: [key: string, on: boolean] }>()
const { me, view, ci, outcomes, selected, select } = usePullList()

const how = computed(() => view.value.grouping[scope])
const where = computed(() => (scope === 'repo' || how.value === 'repo' ? 'number' : how.value === 'owner' ? 'repo' : 'full'))

// One tick for a whole section, over the rows you can do something with.
function ticks(section: TableSection) {
  const items = section.groups.flatMap((g) => g.items).filter((p) => canActOnPull(p, me.value) && !outcomes.value.has(p.url))
  const on = items.filter((p) => selected.value.has(p.url)).length
  return { items, ticked: on === 0 ? false : on === items.length ? true : ('indeterminate' as const) }
}

const drawn = computed(() => {
  let left = limit
  const take = (items: PullItem[]) => {
    const rows = items.slice(0, Math.max(0, left))
    left -= rows.length
    return rows
  }
  return sections.map((section) => ({
    ...section,
    ...ticks(section),
    groups: section.groups.map((group) => {
      const open = how.value === 'none' || !view.value.folded.includes(group.foldKey)
      return { ...group, open, rows: open ? take(group.items) : [] }
    }),
  }))
})
</script>

<template>
  <div class="@container overflow-hidden rounded-lg border border-border">
    <section v-for="(section, i) in drawn" :key="section.title" :aria-label="section.title">
      <div
        class="flex items-center gap-4 px-4 text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase"
        :class="i ? 'h-8 border-y border-border bg-muted/60' : 'h-9 border-b border-border'"
      >
        <Checkbox
          :class="TICK"
          :model-value="section.ticked"
          :disabled="!section.items.length"
          :aria-label="`Select all: ${section.title}`"
          @update:model-value="(v) => select(section.items, v === true)"
          ><Minus v-if="section.ticked === 'indeterminate'" /><Check v-else
        /></Checkbox>
        <h2 class="flex-1">{{ section.title }} · {{ section.count }}</h2>
        <template v-if="!i">
          <span v-if="view.shown.checks && ci" class="w-6 text-center @max-3xl:hidden" title="Checks that run on the last commit">CI</span>
          <span v-if="view.shown.review" class="w-36 @max-3xl:hidden">Status</span>
          <span class="w-64 text-right @max-3xl:hidden @5xl:w-[21rem]">Actions</span>
        </template>
      </div>
      <template v-for="(group, j) in section.groups" :key="group.foldKey">
        <button
          v-if="how !== 'none'"
          type="button"
          class="flex h-9 w-full items-center gap-2.5 bg-muted/40 px-4 text-left hover:bg-muted"
          :class="[j ? 'border-t border-border' : '', group.open ? 'border-b border-b-border' : '']"
          :aria-expanded="group.open"
          @click="emit('fold', group.foldKey, group.open)"
        >
          <ChevronRight class="size-3.5 shrink-0 text-muted-foreground transition-transform" :class="group.open ? 'rotate-90' : ''" />
          <span v-if="how === 'status'" class="size-2 shrink-0 rounded-full" :class="TONE_DOT[group.tone ?? 'neutral']" />
          <Avatar v-else-if="how === 'author'" class="size-[18px]"
            ><AvatarImage v-if="group.items[0]?.author?.avatarUrl" :src="group.items[0].author.avatarUrl" alt="" /><AvatarFallback
              class="text-[10px] uppercase"
              >{{ group.name.slice(0, 1) }}</AvatarFallback
            ></Avatar
          >
          <OwnerIcon v-else :owner="group.items[0]!.owner" class="size-[18px]" />
          <span class="min-w-0 truncate text-[13px] font-semibold">{{ group.name }}</span>
          <span class="text-xs text-muted-foreground tabular-nums">{{ group.items.length }}</span>
        </button>
        <ul v-if="group.rows.length">
          <PullRow v-for="pull in group.rows" :key="pull.url" :pull="pull" :where="where" />
        </ul>
      </template>
    </section>
  </div>
</template>
