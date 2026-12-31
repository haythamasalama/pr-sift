<script setup lang="ts">
import { computed } from 'vue'
import { ListFilter } from '@lucide/vue'
import { NO_PULL_FILTERS, pullFilterCount, type PullFilters, type PullItem } from '@pr-sift/core'
import CountBadge from '@/components/CountBadge.vue'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TOOL } from './controls'
import { filterKinds, toggleFilter } from './filterKinds'

const { pulls, ci } = defineProps<{ pulls: PullItem[]; ci: boolean }>()
const model = defineModel<PullFilters>({ required: true })

const kinds = computed(() => filterKinds(pulls).filter(({ kind }) => ci || kind !== 'checks' || model.value.checks.length > 0))
const count = computed(() => pullFilterCount(model.value))
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button size="xs" variant="ghost" :class="[TOOL, count ? 'text-foreground' : '']"
        ><ListFilter /> Filter<CountBadge v-if="count" :count="count" on
      /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-48">
      <template v-for="k in kinds" :key="k.kind">
        <!-- Nothing here to pick from: it says so, instead of an arrow that opens nothing. -->
        <DropdownMenuItem v-if="!k.choices.length" class="text-muted-foreground focus:bg-transparent" aria-disabled="true" @select.prevent>
          <span class="flex-1">{{ k.name }}</span><span class="text-xs">None</span>
        </DropdownMenuItem>
        <DropdownMenuSub v-else>
          <DropdownMenuSubTrigger>{{ k.name }}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent class="max-h-80 w-56 overflow-y-auto">
            <DropdownMenuCheckboxItem
              v-for="c in k.choices"
              :key="c.value"
              :model-value="model[k.kind].includes(c.value)"
              @update:model-value="(v) => (model = toggleFilter(model, k.kind, c.value, !!v))"
              @select.prevent
            >
              <Avatar v-if="c.avatar !== undefined" class="size-4"
                ><AvatarImage v-if="c.avatar" :src="c.avatar" alt="" /><AvatarFallback class="text-[9px] uppercase">{{
                  c.label.slice(0, 1)
                }}</AvatarFallback></Avatar
              >
              <span v-if="c.color" class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: `#${c.color}` }" />
              <span class="flex-1 truncate">{{ c.label }}</span>
              <CountBadge v-if="c.count" :count="c.count" />
            </DropdownMenuCheckboxItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </template>
      <template v-if="count">
        <DropdownMenuSeparator />
        <DropdownMenuItem @select="model = NO_PULL_FILTERS">Clear filters</DropdownMenuItem>
      </template>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
