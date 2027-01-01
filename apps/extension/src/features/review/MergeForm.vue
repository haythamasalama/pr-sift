<script setup lang="ts">
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { ChevronRight, GitMerge, KeyRound, Plus, RefreshCw } from '@lucide/vue'
import {
  chooseMergeMethod,
  coAuthorChoices,
  defaultMergeMessage,
  formatPerson,
  MERGE_ACTIONS,
  mergeCommitMessage,
  parsePerson,
  rememberCoAuthors,
  type CoAuthorChoice,
  type MergeMethod,
} from '@pr-sift/core'
import { TRACK, TRACK_ITEM } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import { DEFAULTS, getSettings, saveSetting } from '../../lib/settings'
import type { PrInfo, PrRef } from '../../lib/types'
import { onStorageKey } from '../../lib/extension'
import { loadMergeContext, merge, type MergeContext } from './actions'
import ActionAlert from './ActionAlert.vue'
import FixButton from './FixButton.vue'
import { explain, type ActionProblem } from './problem'

const {
  pr,
  info,
  canAct,
  method: initialMethod,
  withoutAi = false,
} = defineProps<{
  pr: PrRef
  info: PrInfo | null
  canAct: boolean
  method?: MergeMethod
  /** Leaves AI co-authors out of this merge, also when the setting for it is off. */
  withoutAi?: boolean
}>()
/** A merge is on its way, so this must stay open. */
const busy = defineModel<boolean>('busy', { default: false })
const emit = defineEmits<{ close: []; merged: [sha: string] }>()

const openSettings = useSettingsOpener()

function editSettings(section: 'token' | 'merging') {
  emit('close')
  openSettings(section)
}

const METHODS: { value: MergeMethod; label: string; action: string; hint: string }[] = [
  { value: 'squash', label: 'Squash', action: MERGE_ACTIONS.squash, hint: 'Combines every commit into one commit on the base branch.' },
  { value: 'merge', label: 'Merge commit', action: MERGE_ACTIONS.merge, hint: 'Keeps every commit as it is, with its own co-authors.' },
  { value: 'rebase', label: 'Rebase', action: MERGE_ACTIONS.rebase, hint: 'Adds every commit to the base branch as it is.' },
]

const WARNINGS: Record<string, { text: string; tone: string }> = {
  dirty: { text: 'This branch has conflicts', tone: 'bg-destructive' },
  blocked: { text: 'Waiting for required reviews or checks', tone: 'bg-attention' },
  behind: { text: 'Behind the base branch', tone: 'bg-attention' },
  unstable: { text: 'Some checks are failing or running', tone: 'bg-attention' },
  draft: { text: 'This pull request is a draft', tone: 'bg-muted-foreground' },
}

const context = shallowRef<MergeContext | null>(null)
const loadError = shallowRef<ActionProblem | null>(null)
const leaveOut = shallowRef(DEFAULTS.leaveOutCoAuthors)
const removed = shallowRef<string[]>(DEFAULTS.removedCoAuthors)
const kept = shallowRef<string[]>(DEFAULTS.keptCoAuthors)
const method = shallowRef<MergeMethod>(DEFAULTS.mergeMethod)
const title = shallowRef('')
const body = shallowRef('')
const people = shallowRef<CoAuthorChoice[]>([])
const custom = shallowRef('')
const customError = shallowRef('')
const details = shallowRef(false)
const error = shallowRef<ActionProblem | null>(null)

const current = computed(() => METHODS.find((m) => m.value === method.value)!)
const warning = computed(() => WARNINGS[context.value?.mergeableState ?? ''])
// GitHub refuses these outright, so the button is off for a merge that can only fail.
const refused = computed(() => ['dirty', 'draft', 'behind'].includes(context.value?.mergeableState ?? ''))
const description = computed(() =>
  info?.base && info.head ? `Into ${info.base} from ${info.head}` : `#${pr.number} ${info?.title ?? ''}`.trim(),
)

const name = (row: CoAuthorChoice) => row.person.name || row.person.email
const leftOut = computed(() => people.value.filter((row) => !row.keep).map(name))
/** What the folded part holds, and who it leaves off the commit: that must never be a surprise. */
const detailsLabel = computed(() =>
  method.value === 'rebase' ? 'Co-authors' : people.value.length || method.value === 'squash' ? 'Message and co-authors' : 'Message',
)
const detailsNote = computed(() => {
  const count = people.value.length
  if (!count) return ''
  const [first, ...rest] = leftOut.value
  if (method.value === 'squash' && first) return `Without ${first}${rest.length ? ` +${rest.length}` : ''}`
  return `${count} co-author${count === 1 ? '' : 's'}`
})

function fillMessage(ctx: MergeContext) {
  if (method.value === 'rebase') return
  const next = defaultMergeMessage(method.value, pr.number, ctx)
  title.value = next.title
  body.value = next.body
}

function choose(value: MergeMethod) {
  method.value = value
  if (context.value) fillMessage(context.value)
}

async function load() {
  loadError.value = null
  const settings = await getSettings()
  leaveOut.value = withoutAi || settings.leaveOutCoAuthors
  removed.value = settings.removedCoAuthors
  kept.value = settings.keptCoAuthors
  try {
    const ctx = await loadMergeContext(pr)
    method.value = chooseMergeMethod(initialMethod ?? settings.mergeMethod, ctx.allowed)
    people.value = coAuthorChoices(ctx.commits, ctx.author, { leaveOut: leaveOut.value, removed: removed.value, kept: kept.value })
    fillMessage(ctx)
    context.value = ctx
  } catch (e) {
    loadError.value = explain(e, 'merge')
  }
}

watch(
  () => canAct,
  (can) => {
    if (can && !context.value) void load()
  },
  { immediate: true },
)

// A new token may be what the details were waiting for.
onScopeDispose(onStorageKey<string>('token', (token) => token && loadError.value && void load()))

function toggle(index: number, keep: boolean) {
  people.value = people.value.map((row, i) => (i === index ? { ...row, keep } : row))
}

function addCustom() {
  const person = parsePerson(custom.value)
  if (!person) {
    customError.value = 'Use the form Name <email@example.com>'
    return
  }
  customError.value = ''
  custom.value = ''
  if (!people.value.some((row) => row.person.email.toLowerCase() === person.email.toLowerCase()))
    people.value = [...people.value, { person, keep: true }]
}

async function remember() {
  await saveSetting('mergeMethod', method.value)
  // With the list turned off, unchecking someone applies to this merge only.
  if (method.value !== 'squash' || !leaveOut.value) return
  const next = rememberCoAuthors(people.value, removed.value, kept.value)
  if (next.removed.join('\n') !== removed.value.join('\n')) await saveSetting('removedCoAuthors', next.removed)
  if (next.kept.join('\n') !== kept.value.join('\n')) await saveSetting('keptCoAuthors', next.kept)
}

async function submit() {
  const ctx = context.value
  if (!ctx) return
  busy.value = true
  error.value = null
  try {
    const sha = await merge(pr, {
      method: method.value,
      sha: ctx.headSha,
      title: title.value.trim(),
      message: mergeCommitMessage(method.value, body.value, people.value),
    })
    await remember()
    emit('merged', sha)
  } catch (e) {
    error.value = explain(e, 'merge')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex min-h-0 flex-col gap-3">
    <div class="flex flex-col gap-0.5">
      <h2 class="text-sm font-medium">{{ current.action }}</h2>
      <p class="truncate text-xs text-muted-foreground" :title="description">{{ description }}</p>
    </div>

    <div v-if="!canAct" class="flex flex-col items-start gap-2 text-xs text-muted-foreground">
      <p class="flex gap-2">
        <KeyRound class="mt-0.5 size-3.5 shrink-0" /> Merging from the review needs a classic GitHub token with the repo scope.
      </p>
      <Button size="sm" variant="outline" @click="editSettings('token')">Connect GitHub</Button>
    </div>
    <div v-else-if="loadError" class="flex flex-col gap-3">
      <ActionAlert :problem="loadError" />
      <span class="flex flex-wrap gap-2">
        <FixButton v-if="loadError.fix" :fix="loadError.fix" :pr="pr" />
        <Button size="sm" variant="outline" @click="load"><RefreshCw /> Try again</Button>
      </span>
    </div>
    <div v-else-if="!context" class="flex flex-col gap-3" aria-label="Loading the merge details">
      <Skeleton class="h-8 w-full rounded-lg" /><Skeleton class="h-8 w-full rounded-lg" /><Skeleton class="h-5 w-44" />
    </div>
    <template v-else>
      <p v-if="warning" class="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span class="size-1.5 shrink-0 rounded-full" :class="warning.tone" />{{ warning.text }}
      </p>
      <ToggleGroup
        type="single"
        size="sm"
        :spacing="0.5"
        :class="[TRACK, 'w-full']"
        :model-value="method"
        aria-label="Merge method"
        @update:model-value="(v) => v && choose(v as MergeMethod)"
      >
        <ToggleGroupItem
          v-for="m in METHODS"
          :key="m.value"
          :value="m.value"
          :class="[TRACK_ITEM, 'flex-1']"
          :title="m.hint"
          :disabled="!context.allowed[m.value]"
        >
          {{ m.label }}
        </ToggleGroupItem>
      </ToggleGroup>
      <Input v-if="method !== 'rebase'" v-model="title" aria-label="Commit title" class="h-8 text-xs md:text-xs" />

      <Collapsible v-if="method !== 'rebase' || people.length" v-model:open="details" class="flex min-h-0 flex-col">
        <CollapsibleTrigger
          class="-mx-1 flex h-7 shrink-0 items-center gap-1.5 rounded-md px-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ChevronRight class="size-3.5 shrink-0 transition-transform" :class="details ? 'rotate-90' : ''" />
          {{ detailsLabel }}
          <span v-if="detailsNote" class="ml-auto truncate pl-3">{{ detailsNote }}</span>
        </CollapsibleTrigger>
        <CollapsibleContent class="-mx-1 flex max-h-[min(300px,45vh)] flex-col gap-3 overflow-y-auto px-1 pt-2 pb-1 [scrollbar-width:thin]">
          <Textarea
            v-if="method !== 'rebase'"
            v-model="body"
            aria-label="Commit message"
            rows="4"
            class="field-sizing-fixed shrink-0 resize-none font-mono text-xs md:text-xs"
            spellcheck="false"
          />
          <template v-if="method === 'squash'">
            <div v-if="people.length" class="flex flex-col gap-2">
              <p class="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                Unchecked people stay off next time.
                <Button variant="link" class="h-auto p-0 text-xs" @click="editSettings('merging')">Edit list</Button>
              </p>
              <label v-for="(row, i) in people" :key="row.person.email" class="flex items-start gap-2 text-xs" :for="`co-author-${i}`">
                <Checkbox :id="`co-author-${i}`" :model-value="row.keep" @update:model-value="(v) => toggle(i, v === true)" />
                <span class="break-all">{{ formatPerson(row.person) }}</span>
              </label>
            </div>
            <div class="flex flex-col gap-1">
              <div class="flex gap-2">
                <Input
                  v-model="custom"
                  class="h-8 text-xs md:text-xs"
                  placeholder="Name <email@example.com>"
                  aria-label="Add a co-author"
                  @keydown.enter.prevent="addCustom"
                />
                <Button variant="outline" class="h-8 text-xs" @click="addCustom"><Plus /> Add</Button>
              </div>
              <p v-if="customError" class="text-xs text-destructive">{{ customError }}</p>
            </div>
          </template>
          <div v-else-if="people.length" class="flex flex-col items-start gap-2 text-xs text-muted-foreground">
            <p>{{ current.label }} keeps every commit as it is, so these co-authors stay in the history. Squash to leave them out.</p>
            <p v-for="row in people" :key="row.person.email" class="break-all">{{ formatPerson(row.person) }}</p>
            <Button v-if="context.allowed.squash" variant="outline" size="sm" @click="choose('squash')">Squash instead</Button>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <ActionAlert v-if="error" :problem="error" />
    </template>

    <div class="flex justify-end gap-2">
      <Button variant="outline" size="sm" @click="emit('close')">Cancel</Button>
      <FixButton v-if="error?.fix" :fix="error.fix" :pr="pr" @used="error = null" />
      <Button
        v-else
        variant="success"
        size="sm"
        :disabled="!context || busy || refused"
        :title="refused ? warning?.text : undefined"
        @click="submit"
      >
        <Spinner v-if="busy" />
        <GitMerge v-else />
        {{ current.action }}
      </Button>
    </div>
  </div>
</template>
