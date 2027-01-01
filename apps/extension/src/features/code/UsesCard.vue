<script setup lang="ts">
import { computed } from 'vue'
import CountBadge from '@/components/CountBadge.vue'
import { PopoverContent } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import type { Problem } from '../review/problem'
import FoundFile from './FoundFile.vue'
import FoundLine from './FoundLine.vue'
import SearchTrouble from './SearchTrouble.vue'
import type { Use } from './useUses'

/** Where the pressed function or class is defined, and where it is used. */
const {
  name,
  from,
  definitions,
  uses,
  status,
  problem,
  beyond = 0,
  onlyOn = '',
} = defineProps<{
  name: string
  /** The place that was pressed. */
  from: { path: string; line: number; col: number }
  definitions: Use[]
  uses: Use[]
  status: 'loading' | 'ready' | 'error'
  problem: Problem | null
  beyond?: number
  /** The only branch GitHub searches, while another one is on screen. */
  onlyOn?: string
}>()
const emit = defineEmits<{ define: [use: Use]; use: [use: Use]; retry: []; outside: [event: Event] }>()

const isFrom = (use: Use) => use.path === from.path && use.line === from.line && use.col === from.col
const byFile = (list: Use[]) => {
  const files = new Map<string, Use[]>()
  for (const use of list) files.set(use.path, [...(files.get(use.path) ?? []), use])
  return [...files]
}
// Pressed where it is defined, the card has nothing to say about that place.
const elsewhere = computed(() => byFile(definitions.filter((use) => !isFrom(use))))
const used = computed(() => byFile(uses))
const files = computed(() => `in ${used.value.length.toLocaleString()} ${used.value.length === 1 ? 'file' : 'files'}`)

const HEAD = 'flex h-9 items-center gap-1.5 px-2.5 pt-1 text-xs font-medium text-muted-foreground'
</script>

<template>
  <PopoverContent
    align="start"
    :align-offset="-14"
    :collision-padding="12"
    class="block max-h-[330px] w-[430px] gap-0 overflow-auto rounded-xl p-1 text-[13px] [scrollbar-width:thin]"
    :aria-label="name"
    @open-auto-focus.prevent
    @close-auto-focus.prevent
    @pointer-down-outside="emit('outside', $event)"
  >
    <section v-if="elsewhere.length" aria-label="Defined in">
      <h2 :class="HEAD">Defined in</h2>
      <div v-for="[path, places] in elsewhere" :key="path" class="pb-1.5">
        <FoundFile :path="path" @click="emit('define', places[0]!)" />
        <FoundLine
          v-for="use in places"
          :key="use.line"
          :line="use.line"
          :text="use.text"
          :col="use.col"
          :words="name"
          @click="emit('define', use)"
        />
      </div>
    </section>
    <p v-else-if="status === 'ready' && !definitions.length" class="px-2.5 pt-2.5 text-xs text-muted-foreground">
      Defined outside this repository.
    </p>

    <section aria-label="Used">
      <h2 :class="HEAD">
        Used
        <Skeleton v-if="status === 'loading'" class="h-2.5 w-20" />
        <template v-else>
          <CountBadge :count="uses.length.toLocaleString()" />
          <span v-if="uses.length" class="font-normal">{{ files }}</span>
        </template>
      </h2>
      <div v-for="[path, places] in used" :key="path" class="pb-1.5">
        <FoundFile :path="path" :count="places.length" @click="emit('use', places[0]!)" />
        <FoundLine
          v-for="use in places"
          :key="`${use.line}:${use.col}`"
          :line="use.line"
          :text="use.text"
          :col="use.col"
          :words="name"
          :current="isFrom(use)"
          @click="emit('use', use)"
        />
      </div>
      <div v-if="status === 'loading'" role="status" aria-label="Looking for uses" class="flex flex-col gap-2.5 px-2.5 py-1.5">
        <div class="flex items-center gap-2"><Skeleton class="size-3.5" /><Skeleton class="h-3 w-2/5" /></div>
        <Skeleton class="ml-6 h-2.5 w-3/5" />
        <Skeleton class="ml-6 h-2.5 w-1/2" />
      </div>
      <SearchTrouble
        v-else-if="status === 'error'"
        class="pt-1 pb-2.5"
        :problem="problem"
        connect="Connect GitHub to look in the other files."
        @retry="emit('retry')"
      />
      <div v-else class="flex flex-col gap-0.5 px-2.5 pb-1.5 text-xs text-muted-foreground empty:hidden">
        <p v-if="beyond">From the first 100 of {{ beyond.toLocaleString() }} files.</p>
        <p v-if="onlyOn">GitHub searches {{ onlyOn }} only.</p>
      </div>
    </section>
  </PopoverContent>
</template>
