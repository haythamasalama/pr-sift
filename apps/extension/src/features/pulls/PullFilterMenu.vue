<script setup lang="ts">
import { computed } from 'vue'
import { ListFilter, X } from '@lucide/vue'
import {
  CHECK_CHOICES,
  NO_PULL_FILTERS,
  REVIEW_CHOICES,
  pullFilterChoices,
  pullFilterCount,
  type PullFilterKind,
  type PullFilters,
  type PullItem,
} from '@pr-sift/core'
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

const { pulls } = defineProps<{ pulls: PullItem[] }>()
const model = defineModel<PullFilters>({ required: true })

interface Choice {
  value: string
  label: string
  count?: number
  avatar?: string
  color?: string
}

const kinds = computed<{ kind: PullFilterKind; name: string; choices: Choice[] }[]>(() => {
  const { authors, labels } = pullFilterChoices(pulls)
  return [
    {
      kind: 'author',
      name: 'Author',
      choices: authors.map((a) => ({ value: a.login, label: a.login, count: a.count, avatar: a.avatarUrl ?? '' })),
    },
    { kind: 'label', name: 'Label', choices: labels.map((l) => ({ value: l.name, label: l.name, count: l.count, color: l.color })) },
    { kind: 'review', name: 'Review', choices: [...REVIEW_CHOICES] },
    { kind: 'checks', name: 'Checks', choices: [...CHECK_CHOICES] },
  ]
})

const count = computed(() => pullFilterCount(model.value))
const active = computed(() =>
  kinds.value.flatMap(({ kind, name, choices }) =>
    model.value[kind].map((value) => ({ kind, name, ...(choices.find((c) => c.value === value) ?? { value, label: value }) }) as const),
  ),
)

function toggle(kind: PullFilterKind, value: string, on: boolean) {
  const others = model.value[kind].filter((v) => v !== value)
  model.value = { ...model.value, [kind]: on ? [...others, value] : others }
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button size="sm" variant="outline"
        ><ListFilter /> Filter<span v-if="count" class="text-muted-foreground">· {{ count }}</span></Button
      >
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" class="w-48">
      <DropdownMenuSub v-for="k in kinds" :key="k.kind">
        <DropdownMenuSubTrigger :disabled="!k.choices.length">{{ k.name }}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent class="max-h-80 w-56 overflow-y-auto">
          <DropdownMenuCheckboxItem
            v-for="c in k.choices"
            :key="c.value"
            :model-value="model[k.kind].includes(c.value)"
            @update:model-value="(v) => toggle(k.kind, c.value, !!v)"
            @select.prevent
          >
            <Avatar v-if="c.avatar !== undefined" class="size-4"
              ><AvatarImage v-if="c.avatar" :src="c.avatar" alt="" /><AvatarFallback class="text-[9px] uppercase">{{
                c.label.slice(0, 1)
              }}</AvatarFallback></Avatar
            >
            <span v-if="c.color" class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: `#${c.color}` }" />
            <span class="flex-1 truncate">{{ c.label }}</span>
            <span v-if="c.count" class="text-xs text-muted-foreground tabular-nums">{{ c.count }}</span>
          </DropdownMenuCheckboxItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <template v-if="count">
        <DropdownMenuSeparator />
        <DropdownMenuItem @select="model = NO_PULL_FILTERS">Clear filters</DropdownMenuItem>
      </template>
    </DropdownMenuContent>
  </DropdownMenu>
  <span
    v-for="f in active"
    :key="`${f.kind}:${f.value}`"
    class="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-muted pr-1 pl-2 text-xs"
  >
    <span class="text-muted-foreground">{{ f.name }}</span>
    <span v-if="f.color" class="size-1.5 rounded-full" :style="{ backgroundColor: `#${f.color}` }" />
    {{ f.label }}
    <Button
      variant="ghost"
      size="icon-xs"
      class="size-5 text-muted-foreground"
      :aria-label="`Remove the ${f.name.toLowerCase()} filter ${f.label}`"
      @click="toggle(f.kind, f.value, false)"
      ><X
    /></Button>
  </span>
</template>
