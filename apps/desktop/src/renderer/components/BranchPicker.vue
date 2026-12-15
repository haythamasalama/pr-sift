<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Check, ChevronDown, GitBranch } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatAgo } from '~/format'

// Pick the branch to stand on, like GitHub Desktop's branch picker: type to find it, choose it to switch.
// It only lists and picks; the page that shows it does the switching.
export interface PickItem {
  repo: string
  // The repository's name, shown as a heading when the list has several.
  repoName?: string
  name: string
  current: boolean
  worktree?: string
  lastCommit: number
}
const props = defineProps<{
  items: PickItem[]
  // What the button says: the current branch, or a word when there are several repositories.
  label: string
  variant?: 'chip' | 'button'
  busy?: string
  loading?: boolean
}>()
const emit = defineEmits<{ open: [open: boolean]; pick: [item: PickItem] }>()

const query = shallowRef('')
const input = useTemplateRef<HTMLInputElement>('input')
// Typing goes straight into the filter.
function focusInput(e: Event) {
  e.preventDefault()
  input.value?.focus()
}
function onOpen(value: boolean) {
  open.value = value
  if (value) query.value = ''
  emit('open', value)
}

// Typed letters stay in the filter (not the menu's type-to-jump). Escape and the arrows still reach the menu,
// and Enter picks the first branch that matches.
const open = shallowRef(false)
function onKey(e: KeyboardEvent) {
  if (['Escape', 'ArrowDown', 'ArrowUp', 'Tab'].includes(e.key)) return
  e.stopPropagation()
  if (e.key !== 'Enter') return
  const first = groups.value.flatMap((g) => g.rows).find((b) => !b.current && !blocked(b))
  if (!first) return
  e.preventDefault()
  open.value = false
  emit('pick', first)
}

const LIMIT = 60
const groups = computed(() => {
  const q = query.value.trim().toLowerCase()
  const found = props.items
    .filter((b) => !q || b.name.toLowerCase().includes(q) || b.repoName?.toLowerCase().includes(q))
    .sort((a, b) => Number(b.current) - Number(a.current) || b.lastCommit - a.lastCommit)
    .slice(0, LIMIT)
  const byRepo = new Map<string, PickItem[]>()
  for (const b of found) byRepo.set(b.repo, [...(byRepo.get(b.repo) ?? []), b])
  return [...byRepo.entries()].map(([repo, rows]) => ({ repo, name: rows[0]?.repoName ?? '', rows }))
})
const several = computed(() => new Set(props.items.map((b) => b.repo)).size > 1)
const total = computed(() => groups.value.reduce((n, g) => n + g.rows.length, 0))
const blocked = (b: PickItem) => !!b.worktree && !b.current
</script>

<template>
  <DropdownMenu :open="open" @update:open="onOpen">
    <DropdownMenuTrigger as-child>
      <button
        v-if="variant === 'chip'"
        type="button"
        aria-label="Current branch"
        title="Current branch. Click to switch."
        class="inline-flex max-w-[300px] shrink-0 items-center gap-1 rounded-md bg-emphasis/15 px-1.5 py-px font-mono text-[11px] text-emphasis hover:bg-emphasis/25"
      >
        <GitBranch class="size-3 shrink-0" /><span class="truncate">{{ label }}</span
        ><ChevronDown class="size-3 shrink-0" />
      </button>
      <Button v-else size="sm" variant="outline" class="max-w-[280px]" aria-label="Switch branch">
        <GitBranch /><span class="truncate font-mono text-[12.5px]">{{ label }}</span
        ><ChevronDown class="text-muted-foreground" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" class="w-80 p-0" @open-auto-focus="focusInput">
      <div class="border-b border-border p-1.5">
        <input
          ref="input"
          v-model="query"
          aria-label="Find a branch"
          placeholder="Switch to a branch"
          class="h-8 w-full rounded-md bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground"
          @keydown="onKey"
        />
      </div>
      <div class="max-h-[340px] overflow-y-auto p-1">
        <template v-for="(g, i) in groups" :key="g.repo">
          <DropdownMenuSeparator v-if="several && i > 0" />
          <DropdownMenuLabel v-if="several" class="text-xs font-medium text-muted-foreground">{{ g.name }}</DropdownMenuLabel>
          <DropdownMenuItem
            v-for="b in g.rows"
            :key="b.name"
            :disabled="blocked(b)"
            :title="blocked(b) ? `Checked out in ${b.worktree}` : undefined"
            @select="(e: Event) => (b.current ? e.preventDefault() : emit('pick', b))"
          >
            <Check class="shrink-0" :class="b.current ? '' : 'invisible'" />
            <span class="min-w-0 flex-1 truncate font-mono text-[12.5px]">{{ b.name }}</span>
            <span v-if="busy === `${b.repo}\u0000${b.name}`" class="text-xs text-muted-foreground">Switching…</span>
            <span v-else-if="blocked(b)" class="text-xs text-muted-foreground">In a worktree</span>
            <span v-else class="text-xs text-muted-foreground">{{ formatAgo(b.lastCommit) }}</span>
          </DropdownMenuItem>
        </template>
        <p v-if="!total && !loading" class="px-2 py-3 text-sm text-muted-foreground">
          {{ items.length ? 'No branch matches.' : 'No branches here.' }}
        </p>
        <div v-if="!total && loading" class="flex flex-col gap-2 p-2" role="status" aria-label="Loading branches">
          <Skeleton v-for="n in 4" :key="n" class="h-4" :style="{ width: `${90 - n * 12}%` }" />
        </div>
      </div>
      <template v-if="$slots.footer">
        <DropdownMenuSeparator class="my-0" />
        <div class="p-1"><slot name="footer" /></div>
      </template>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
