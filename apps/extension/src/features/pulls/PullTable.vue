<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight, Minus, Check } from '@lucide/vue'
import { canActOnPull, type PullGroup, type PullItem, type PullScope } from '@pr-sift/core'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import CountBadge from '../../components/CountBadge.vue'
import { usePullList } from './context'
import { TICK } from './controls'
import { TONE_DOT } from './tones'
import OwnerIcon from './OwnerIcon.vue'
import PullRow from './PullRow.vue'
import RepoLink from './RepoLink.vue'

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
const { me, view, outcomes, selected, select } = usePullList()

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
  <div class="@container flex flex-col gap-6">
    <section v-for="section in drawn" :key="section.title" :aria-label="section.title">
      <div class="flex h-9 items-center gap-4 px-3.5">
        <Checkbox
          :class="TICK"
          :model-value="section.ticked"
          :disabled="!section.items.length"
          :aria-label="`Select all: ${section.title}`"
          @update:model-value="(v) => select(section.items, v === true)"
          ><Minus v-if="section.ticked === 'indeterminate'" /><Check v-else
        /></Checkbox>
        <h3 class="flex flex-1 items-center gap-2 text-[13px] font-medium">{{ section.title }} <CountBadge :count="section.count" /></h3>
      </div>
      <template v-for="group in section.groups" :key="group.foldKey">
        <!-- A band for each group, so where one ends and the next starts is seen from afar. A repository's opens it, and
             the arrow folds it. Any other group only folds, wherever it is pressed. -->
        <div
          v-if="how !== 'none'"
          class="relative mt-1.5 flex h-10 items-center gap-2.5 rounded-lg bg-muted pr-3.5 pl-2 inset-ring inset-ring-(--edge) hover:bg-well [ul+&]:mt-4"
        >
          <Button
            variant="ghost"
            size="icon-sm"
            class="text-muted-foreground aria-expanded:bg-transparent"
            :class="
              how === 'repo'
                ? 'z-1 hover:bg-foreground/10 aria-expanded:hover:bg-foreground/10'
                : 'static after:absolute after:inset-0 after:rounded-lg hover:bg-transparent'
            "
            :aria-expanded="group.open"
            @click="emit('fold', group.foldKey, group.open)"
            ><ChevronRight class="size-3.5 transition-transform" :class="group.open ? 'rotate-90' : ''" /><span class="sr-only">{{
              group.name
            }}</span></Button
          >
          <span v-if="how === 'status'" class="size-2 shrink-0 rounded-full" :class="TONE_DOT[group.tone ?? 'neutral']" />
          <Avatar v-else-if="how === 'author'" class="size-[18px]"
            ><AvatarImage v-if="group.items[0]?.author?.avatarUrl" :src="group.items[0].author.avatarUrl" alt="" /><AvatarFallback
              class="text-[10px] uppercase"
              >{{ group.name.slice(0, 1) }}</AvatarFallback
            ></Avatar
          >
          <OwnerIcon v-else :owner="group.items[0]!.owner" class="size-[18px]" />
          <RepoLink
            v-if="how === 'repo'"
            :owner="group.items[0]!.owner"
            :repo="group.items[0]!.repo"
            class="min-w-0 truncate text-[13px] font-semibold after:absolute after:inset-0 after:rounded-lg hover:underline focus-visible:after:ring-2 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
            >{{ group.name }}</RepoLink
          >
          <span v-else class="min-w-0 truncate text-[13px] font-semibold">{{ group.name }}</span>
          <CountBadge :count="group.items.length" />
        </div>
        <ul v-if="group.rows.length" :class="how === 'none' ? '' : 'pt-1 [&>li:first-child]:before:hidden'">
          <PullRow v-for="pull in group.rows" :key="pull.url" :pull="pull" :where="where" />
        </ul>
      </template>
    </section>
  </div>
</template>
