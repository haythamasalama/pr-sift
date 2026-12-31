<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef } from 'vue'
import { Check, ChevronDown, CircleCheck, ClipboardCopy, Pencil, RotateCcw, Trash2 } from '@lucide/vue'
import { TRACK, TRACK_ITEM } from '@/components/controls'
import CountBadge from '@/components/CountBadge.vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { NotePatch } from './useNotes'
import { buildReviewPrompt, describeLines, noteCode, startOf } from '@pr-sift/core'
import type { Note, PrFile, PrRef } from '../../lib/types'
import Modal from '../../components/Modal.vue'
import FileIcon from '../icons/FileIcon.vue'
import CodeQuote from './CodeQuote.vue'
import { NOTE_ACTION, NOTE_CARD, NOTE_SAVE } from './noteShape'
import { getSettings, saveSetting } from '../../lib/settings'
import { assistantById, assistantsOfKind, type AssistantId } from './assistants'

const { pr, title, notes, files } = defineProps<{ pr: PrRef; title: string; notes: Note[]; files: PrFile[] }>()
const emit = defineEmits<{
  close: []
  jump: [file: string, note?: string]
  remove: [id: string]
  update: [id: string, patch: NotePatch]
  clear: []
}>()
const showResolved = defineModel<boolean>('showResolved', { default: false })

const editingId = shallowRef('')
const draft = shallowRef('')

function startEdit(n: Note) {
  editingId.value = n.id
  draft.value = n.text
}

function saveEdit() {
  if (draft.value.trim()) emit('update', editingId.value, { text: draft.value.trim() })
  editingId.value = ''
}

const copied = shallowRef(false)
const confirmClear = shallowRef(false)

const counts = computed(() => {
  const resolved = notes.filter((n) => n.resolved).length
  return { open: notes.length - resolved, resolved, all: notes.length }
})

const TABS = [
  { id: 'open', label: 'Open' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'all', label: 'All' },
] as const
type Tab = (typeof TABS)[number]['id']
const EMPTY: Record<Tab, string> = { open: 'Every note is resolved', resolved: 'Nothing resolved yet', all: 'No notes yet' }
const tab = shallowRef<Tab>(counts.value.open || !counts.value.all ? 'open' : 'all')
const listed = computed(() => notes.filter((n) => tab.value === 'all' || !!n.resolved === (tab.value === 'resolved')))

function pick(id: Tab) {
  tab.value = id
  confirmClear.value = false
}

const list = useTemplateRef<HTMLElement>('list')
/** A resolved note leaves the tab it was in, so the keyboard goes on to the one that takes its place. */
async function resolve(n: Note, e: Event) {
  const from = (e.currentTarget as HTMLElement).closest('article')
  const at = from ? [...(list.value?.querySelectorAll('article') ?? [])].indexOf(from) : -1
  emit('update', n.id, { resolved: !n.resolved })
  await nextTick()
  if (tab.value === 'all' || at < 0) return
  const left = [...(list.value?.querySelectorAll<HTMLElement>('article [data-resolve]') ?? [])]
  left[Math.min(at, left.length - 1)]?.focus({ preventScroll: true })
}

const splitPath = (file: string) => {
  const i = file.lastIndexOf('/')
  return { dir: i === -1 ? '' : file.slice(0, i + 1), name: file.slice(i + 1) }
}

const patches = computed(() => new Map(files.map((f) => [f.filename, f.patch])))
const codeOf = (n: Note) => n.quote.trim() || noteCode(patches.value.get(n.file), n)

const grouped = computed(() => {
  const map = new Map<string, Note[]>()
  for (const n of [...listed.value].sort((a, b) => a.file.localeCompare(b.file) || startOf(a) - startOf(b))) {
    map.set(n.file, [...(map.get(n.file) ?? []), n])
  }
  return [...map]
})

const assistant = shallowRef(assistantById(undefined))
const idleLabel = computed(() => (assistant.value.kind === 'clipboard' ? 'Copy prompt' : `Copy for ${assistant.value.label}`))
const copiedLabel = computed(() => (assistant.value.kind === 'clipboard' ? 'Copied' : `Paste in ${assistant.value.label}`))
const clipboardOnly = assistantById('clipboard')
onMounted(async () => (assistant.value = assistantById((await getSettings()).assistant)))

function chooseAssistant(id: AssistantId) {
  assistant.value = assistantById(id)
  return saveSetting('assistant', id)
}

async function copy() {
  await navigator.clipboard.writeText(buildReviewPrompt(pr, title, notes, files))
  copied.value = true
  setTimeout(() => (copied.value = false), 2500)
  if (assistant.value.url) window.open(assistant.value.url, '_blank', 'noopener')
}

function clear() {
  if (!confirmClear.value) {
    confirmClear.value = true
    setTimeout(() => (confirmClear.value = false), 3000)
    return
  }
  confirmClear.value = false
  if (tab.value === 'all') return emit('clear')
  for (const n of listed.value) emit('remove', n.id)
}
/** What Delete takes away is what this tab shows, and it says so before it does. */
const clearLabel = computed(() => {
  const n = listed.value.length
  const kind = tab.value === 'all' ? '' : ` ${tab.value}`
  return `Delete ${n}${kind} ${n === 1 ? 'note' : 'notes'}`
})
</script>

<template>
  <Modal title="Private notes" description="Only you can see these" @close="emit('close')">
    <template v-if="notes.length" #head>
      <ToggleGroup
        type="single"
        :spacing="0.5"
        :class="TRACK"
        :model-value="tab"
        aria-label="Which notes"
        @update:model-value="(v) => v && pick(v as Tab)"
      >
        <ToggleGroupItem v-for="t in TABS" :key="t.id" :value="t.id" :class="[TRACK_ITEM, 'gap-1.5 pr-1.5']">
          {{ t.label }} <CountBadge :count="counts[t.id]" :on="tab === t.id" />
        </ToggleGroupItem>
      </ToggleGroup>
    </template>

    <Empty v-if="!listed.length" class="h-full border-0 p-4">
      <EmptyHeader>
        <EmptyTitle class="text-sm">{{ notes.length ? EMPTY[tab] : EMPTY.all }}</EmptyTitle>
        <EmptyDescription v-if="!notes.length">Hover a line of code and press +.</EmptyDescription>
      </EmptyHeader>
    </Empty>

    <div v-else ref="list" class="flex flex-col gap-5">
      <section v-for="[file, inFile] in grouped" :key="file" class="flex flex-col gap-2">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="flex min-w-0 items-center gap-1.5 rounded-sm text-left font-mono text-xs outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
            :title="file"
            @click="emit('jump', file)"
          >
            <FileIcon :path="file" />
            <span class="min-w-0 truncate"
              ><span class="text-muted-foreground">{{ splitPath(file).dir }}</span
              ><span class="font-medium">{{ splitPath(file).name }}</span></span
            >
          </button>
          <CountBadge :count="inFile.length" />
        </div>

        <article v-for="n in inFile" :key="n.id" :class="NOTE_CARD" class="max-w-none min-w-0">
          <header class="flex items-center gap-1 py-1.5 pr-1.5 pl-3 text-xs">
            <CircleCheck v-if="n.resolved" class="size-3.5 shrink-0 text-success-fg" aria-label="Resolved" />
            <button
              type="button"
              class="rounded-sm font-medium tabular-nums outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
              title="Show it in the code"
              @click="emit('jump', n.file, n.id)"
            >
              {{ describeLines(n) }}
            </button>
            <span v-if="n.side === 'old'" class="text-muted-foreground"> · removed code</span>
            <span class="flex-1" />
            <Button
              variant="ghost"
              size="icon-xs"
              data-resolve
              :class="NOTE_ACTION"
              :aria-label="n.resolved ? 'Reopen note' : 'Mark note as resolved'"
              :title="n.resolved ? 'Reopen' : 'Resolve'"
              @click="resolve(n, $event)"
            >
              <RotateCcw v-if="n.resolved" /><CircleCheck v-else />
            </Button>
            <Button
              v-if="editingId !== n.id"
              variant="ghost"
              size="icon-xs"
              :class="NOTE_ACTION"
              aria-label="Edit note"
              title="Edit"
              @click="startEdit(n)"
              ><Pencil
            /></Button>
            <Button
              variant="ghost"
              size="icon-xs"
              :class="NOTE_ACTION"
              aria-label="Delete note"
              title="Delete"
              @click="emit('remove', n.id)"
              ><Trash2
            /></Button>
          </header>

          <div v-if="editingId === n.id" class="flex flex-col gap-2 px-2 pb-2">
            <Textarea
              v-model="draft"
              dir="auto"
              rows="3"
              class="min-h-16 text-[13px] leading-5 md:text-[13px]"
              @keydown.enter.ctrl.prevent="saveEdit"
              @keydown.enter.meta.prevent="saveEdit"
              @keydown.esc.stop="editingId = ''"
            />
            <div class="flex justify-end gap-1.5">
              <Button size="sm" variant="outline" @click="editingId = ''">Cancel</Button>
              <Button size="sm" :class="NOTE_SAVE" :disabled="!draft.trim()" @click="saveEdit">Save note</Button>
            </div>
          </div>
          <p v-else dir="auto" class="px-3 pb-2.5 text-[13px] leading-5 break-words whitespace-pre-wrap">{{ n.text }}</p>

          <!-- The note is what they came for, so the code under it is a glance: four lines, and the rest scrolls. -->
          <div v-if="codeOf(n)" class="max-h-[92px] overflow-auto overscroll-contain border-t px-3 py-1.5">
            <CodeQuote :code="codeOf(n)" :filename="n.file" class="w-max whitespace-pre" />
          </div>
        </article>
      </section>
    </div>

    <template v-if="notes.length" #footer>
      <div class="flex min-h-7 items-center gap-2">
        <div v-if="tab !== 'open' && counts.resolved" class="flex min-w-0 items-center gap-2">
          <Switch id="show-resolved" v-model="showResolved" />
          <Label for="show-resolved" class="min-w-0 truncate text-xs font-normal">Show resolved notes in the code</Label>
        </div>
        <span class="flex-1" />
        <Button
          v-if="listed.length"
          :variant="confirmClear ? 'destructive' : 'outline'"
          size="sm"
          class="shrink-0"
          :aria-label="clearLabel"
          :title="confirmClear ? undefined : clearLabel"
          @click="clear"
        >
          <Trash2 /> {{ confirmClear ? `${clearLabel}?` : 'Delete' }}
        </Button>
        <div v-if="tab !== 'resolved'" class="flex shrink-0">
          <Button
            size="sm"
            class="rounded-r-none"
            :disabled="!counts.open"
            :title="assistant.url ? `Copies the open notes and opens ${assistant.label}` : 'Copies the open notes'"
            @click="copy"
          >
            <Check v-if="copied" />
            <ClipboardCopy v-else />
            <span class="grid">
              <span class="col-start-1 row-start-1" :class="{ invisible: copied }">{{ idleLabel }}</span>
              <span class="col-start-1 row-start-1" :class="{ invisible: !copied }" :aria-hidden="!copied">{{ copiedLabel }}</span>
            </span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button size="icon-sm" class="rounded-l-none border-l border-primary-foreground/20" aria-label="Choose the assistant">
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-48">
              <DropdownMenuRadioGroup :model-value="assistant.id" @update:model-value="(v) => chooseAssistant(v as AssistantId)">
                <DropdownMenuLabel>Coding agents</DropdownMenuLabel>
                <DropdownMenuRadioItem v-for="a in assistantsOfKind('agent')" :key="a.id" :value="a.id">{{
                  a.label
                }}</DropdownMenuRadioItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Chat</DropdownMenuLabel>
                <DropdownMenuRadioItem v-for="a in assistantsOfKind('chat')" :key="a.id" :value="a.id">{{ a.label }}</DropdownMenuRadioItem>
                <DropdownMenuSeparator />
                <DropdownMenuRadioItem :value="clipboardOnly.id">{{ clipboardOnly.label }}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </template>
  </Modal>
</template>
