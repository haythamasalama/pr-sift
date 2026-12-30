<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import { Check, ChevronDown, GitBranch, RefreshCw, Search } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchBranches, type RepoRef } from './source'

const { repo, current, defaultBranch } = defineProps<{ repo: RepoRef; current: string; defaultBranch: string }>()
const emit = defineEmits<{ pick: [branch: string] }>()

const SHOWN = 200

const open = shallowRef(false)
const query = shallowRef('')
const typed = refDebounced(query, 250)
const names = shallowRef<string[] | null>(null)
const more = shallowRef(false)
const failed = shallowRef(false)
const searching = shallowRef(false)

async function load() {
  failed.value = false
  names.value = null
  try {
    const found = await fetchBranches(repo)
    names.value = found.names
    more.value = found.more
  } catch {
    failed.value = true
  }
}

watch(open, (now) => {
  query.value = ''
  if (now) void load()
})

watch(typed, async (words) => {
  const wanted = words.trim()
  if (!more.value || !wanted) return
  searching.value = true
  const found = await fetchBranches(repo, wanted).catch(() => null)
  if (typed.value.trim() !== wanted) return
  searching.value = false
  if (found) names.value = [...new Set([...(names.value ?? []), ...found.names])]
})

// A commit, as opened from a pull request of a fork.
const label = computed(() => (/^[0-9a-f]{40}$/.test(current) ? current.slice(0, 7) : current))
const list = computed(() => {
  const words = query.value.trim().toLowerCase()
  const rank = (name: string) => (name === current ? 0 : name === defaultBranch ? 1 : 2)
  return [...new Set([current, ...(defaultBranch ? [defaultBranch] : []), ...(names.value ?? [])])]
    .filter((name) => name.toLowerCase().includes(words))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, SHOWN)
})

function pick(name: string) {
  open.value = false
  if (name !== current) emit('pick', name)
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button
        variant="ghost"
        size="xs"
        class="h-[26px] max-w-[16rem] min-w-0 gap-1.5 rounded-sm bg-well px-2 font-mono text-xs font-normal text-foreground hover:bg-well hover:brightness-95 dark:hover:bg-well dark:hover:brightness-125 [&_svg]:size-[13px]"
        title="Switch branch"
        :aria-label="`Switch branch, now ${current}`"
      >
        <GitBranch /> <span class="truncate">{{ label }}</span> <ChevronDown />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" class="flex w-72 flex-col gap-0 p-0">
      <div class="relative flex items-center border-b p-2">
        <Search class="pointer-events-none absolute left-4 size-3.5 text-muted-foreground" />
        <Input
          v-model="query"
          placeholder="Find a branch"
          aria-label="Find a branch"
          class="h-7 border-0 bg-transparent pl-7 text-xs shadow-none focus-visible:ring-0 md:text-xs dark:bg-transparent"
        />
      </div>
      <div v-if="failed" class="flex items-center justify-between gap-2 p-3 text-xs text-muted-foreground">
        Could not read the branches. <Button variant="outline" size="xs" @click="load"><RefreshCw /> Try again</Button>
      </div>
      <div v-else class="max-h-72 overflow-y-auto p-1">
        <div v-if="!names" role="status" aria-label="Loading branches" class="flex flex-col gap-3.5 px-2 py-2.5">
          <Skeleton v-for="n in 5" :key="n" class="h-2.5" :style="{ width: `${35 + ((n * 29) % 45)}%` }" />
        </div>
        <template v-else>
          <button
            v-for="name in list"
            :key="name"
            type="button"
            class="flex h-7 w-full items-center gap-2 rounded-sm px-2 text-left font-mono text-xs hover:bg-accent"
            :title="name"
            :aria-current="name === current ? 'true' : undefined"
            @click="pick(name)"
          >
            <Check class="size-3.5 shrink-0" :class="name === current ? '' : 'invisible'" />
            <span class="min-w-0 flex-1 truncate">{{ name }}</span>
            <span v-if="name === defaultBranch" class="font-sans text-[11px] text-muted-foreground">default</span>
          </button>
          <Skeleton v-if="searching" class="mx-2 my-2 h-2.5 w-1/2" />
          <p v-else-if="!list.length" class="px-2 py-1.5 text-xs text-muted-foreground">No branch matches.</p>
        </template>
      </div>
    </PopoverContent>
  </Popover>
</template>
