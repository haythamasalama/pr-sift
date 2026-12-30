<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { Check, CircleAlert, Minus, Plus, Search } from '@lucide/vue'
import type { PullItem, PullLabel } from '@pr-sift/core'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { openOptions } from '../../lib/extension'
import { GhError, reason } from '../review/github'
import { usePullList } from './context'
import { createLabel, repoLabels, setLabel } from './labels'

// Changes the labels of one row, or of every ticked row of one repository.
const { pulls, side = 'bottom' } = defineProps<{ pulls: PullItem[]; side?: 'top' | 'bottom' }>()
const { labelled } = usePullList()

const open = shallowRef(false)
const text = shallowRef('')
const labels = shallowRef<PullLabel[] | null>(null)
const problem = shallowRef('')
const tokenProblem = shallowRef(false)
const creating = shallowRef(false)

const first = computed(() => pulls[0]!)
const has = (pull: PullItem, name: string) => pull.labels.some((l) => l.name === name)
function stateOf(name: string): 'true' | 'false' | 'mixed' {
  const on = pulls.filter((pull) => has(pull, name)).length
  return on === 0 ? 'false' : on === pulls.length ? 'true' : 'mixed'
}

const query = computed(() => text.value.trim())
const matches = computed(() => (labels.value ?? []).filter((l) => l.name.toLowerCase().includes(query.value.toLowerCase())))
// Creating one takes push access, while using one does not.
const canCreate = computed(
  () =>
    !!labels.value && !!query.value && first.value.canPush && !labels.value.some((l) => l.name.toLowerCase() === query.value.toLowerCase()),
)

function fail(e: unknown) {
  tokenProblem.value = e instanceof GhError && [401, 403, 404].includes(e.status) && !e.retryAt
  problem.value = tokenProblem.value ? `Your token can’t change labels here. ${reason(e)}` : reason(e)
}

async function load() {
  problem.value = ''
  labels.value = null
  try {
    const all = await repoLabels(first.value)
    // The ones in use come first, and keep that place while you tick.
    labels.value = [...all.filter((l) => stateOf(l.name) !== 'false'), ...all.filter((l) => stateOf(l.name) === 'false')]
  } catch (e) {
    labels.value = []
    fail(e)
  }
}
watch(open, (now) => {
  if (!now) return
  text.value = ''
  void load()
})

// One at a time, so quick clicks reach GitHub in the order they were made.
let queue = Promise.resolve()
function toggle(label: PullLabel) {
  const on = stateOf(label.name) !== 'true'
  problem.value = ''
  for (const pull of pulls.filter((p) => has(p, label.name) !== on)) {
    labelled(pull, label, on)
    queue = queue.then(() =>
      setLabel(pull, label.name, on).catch((e: unknown) => {
        labelled(pull, label, !on)
        fail(e)
      }),
    )
  }
}

async function create() {
  if (creating.value) return
  creating.value = true
  problem.value = ''
  try {
    const label = await createLabel(first.value, query.value)
    labels.value = [label, ...(labels.value ?? [])]
    text.value = ''
    toggle(label)
  } catch (e) {
    fail(e)
  } finally {
    creating.value = false
  }
}

function onEnter() {
  if (matches.value[0]) toggle(matches.value[0])
  else if (canCreate.value) void create()
}
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child><slot /></PopoverTrigger>
    <PopoverContent align="start" :side="side" class="flex w-64 flex-col gap-0 p-0" aria-label="Labels">
      <InputGroup
        class="h-9 rounded-none border-0 border-b bg-transparent shadow-none has-[[data-slot=input-group-control]:focus-visible]:border-border has-[[data-slot=input-group-control]:focus-visible]:ring-0"
      >
        <InputGroupAddon><Search class="size-3.5" /></InputGroupAddon>
        <InputGroupInput
          v-model="text"
          class="text-xs md:text-xs"
          placeholder="Find a label"
          aria-label="Find a label"
          @keydown.enter.prevent="onEnter"
        />
      </InputGroup>
      <div class="flex max-h-64 flex-col overflow-y-auto p-1">
        <template v-if="!labels">
          <div v-for="n in 5" :key="n" class="flex h-8 items-center px-2"><Skeleton class="h-3" :class="n % 2 ? 'w-28' : 'w-20'" /></div>
        </template>
        <button
          v-for="l in matches"
          :key="l.name"
          type="button"
          role="checkbox"
          :aria-checked="stateOf(l.name)"
          class="flex min-h-8 shrink-0 items-center gap-2 rounded-sm px-2 py-1 text-left text-xs outline-none hover:bg-accent focus-visible:bg-accent"
          @click="toggle(l)"
        >
          <span class="flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5">
            <Check v-if="stateOf(l.name) === 'true'" /><Minus v-else-if="stateOf(l.name) === 'mixed'" />
          </span>
          <span class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: `#${l.color}` }" />
          <span class="min-w-0 flex-1 break-words">{{ l.name }}</span>
        </button>
        <Button
          v-if="canCreate"
          variant="ghost"
          size="sm"
          class="h-auto min-h-8 shrink-0 justify-start rounded-sm px-2 text-xs font-normal whitespace-normal"
          :disabled="creating"
          @click="create"
          ><Plus /> <span class="min-w-0 text-left break-words">Create “{{ query }}”</span></Button
        >
        <p v-else-if="labels && !matches.length && !problem" class="px-2 py-3 text-center text-xs text-muted-foreground">
          {{ query ? 'No labels match' : 'This repository has no labels' }}
        </p>
      </div>
      <p v-if="problem" role="alert" class="flex gap-1.5 border-t px-3 py-2 text-xs text-destructive">
        <CircleAlert class="mt-px size-3.5 shrink-0" /><span class="min-w-0 flex-1 break-words"
          >{{ problem }}
          <Button v-if="tokenProblem" variant="link" class="h-auto p-0 text-xs" @click="openOptions('token')">Update token</Button></span
        >
      </p>
    </PopoverContent>
  </Popover>
</template>
