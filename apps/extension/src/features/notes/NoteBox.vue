<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { CircleCheck, Lock, Pencil, RotateCcw, Send, Trash2 } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useNotesContext } from './useNotes'
import { describeLines, lineText, startOf, type LineRange } from '@pr-sift/core'
import type { DiffRow, Note } from '../../lib/types'
import { reason } from '../review/github'
import NoteEditor from './NoteEditor.vue'
import CodeQuote from './CodeQuote.vue'
import { NOTE_ACTION, NOTE_CARD, NOTE_GROUND, NOTE_QUOTE } from './noteShape'

const { note, rows } = defineProps<{ note: Note; rows?: DiffRow[] }>()
const emit = defineEmits<{
  /** The lines while they are being changed. */
  range: [range: LineRange | null]
  /** The pointer or the keyboard is on the note, so its lines can stand out. */
  point: [on: boolean]
}>()
const ctx = useNotesContext()
const editing = shallowRef(false)
const posting = shallowRef(false)
const error = shallowRef('')

function startEditing() {
  editing.value = true
  if (rows) emit('range', { start: startOf(note), end: note.line })
}

function stopEditing() {
  editing.value = false
  emit('range', null)
}

async function save(text: string, range?: LineRange) {
  const patch = range
    ? {
        text,
        line: range.end,
        startLine: range.start < range.end ? range.start : undefined,
        lineText: rows ? lineText(rows, note.side, range.end) : note.lineText,
      }
    : { text }
  await ctx.update(note.id, patch)
  stopEditing()
}

const actions = computed(() => [
  note.resolved
    ? { icon: RotateCcw, title: 'Reopen', label: 'Reopen note', run: () => ctx.update(note.id, { resolved: false }) }
    : { icon: CircleCheck, title: 'Resolve', label: 'Mark note as resolved', run: () => ctx.update(note.id, { resolved: true }) },
  { icon: Pencil, title: 'Edit', label: 'Edit note', run: startEditing },
  { icon: Trash2, title: 'Delete', label: 'Delete note', run: () => ctx.remove(note.id) },
])

async function post() {
  if (!ctx.canPost.value) return ctx.openOnGithub(note)
  posting.value = true
  error.value = ''
  try {
    await ctx.post(note)
  } catch (e) {
    error.value = reason(e)
  } finally {
    posting.value = false
  }
}
</script>

<template>
  <NoteEditor
    v-if="editing"
    :quote="note.quote"
    :file="note.file"
    :text="note.text"
    :rows="rows"
    :side="note.side"
    :range="{ start: startOf(note), end: note.line }"
    @range="emit('range', $event)"
    @save="save"
    @cancel="stopEditing"
    @open-github="ctx.openOnGithub(note)"
  />
  <div
    v-else
    :data-note="note.id"
    :class="[NOTE_GROUND, note.resolved ? 'text-muted-foreground' : '']"
    @mouseenter="emit('point', true)"
    @mouseleave="emit('point', false)"
    @focusin="emit('point', true)"
    @focusout="emit('point', false)"
  >
    <article class="@container" :class="[NOTE_CARD, note.resolved ? 'opacity-70' : '']">
      <header class="flex items-center gap-1 py-1.5 pr-1.5 pl-3 text-xs">
        <Lock class="mr-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p class="min-w-0 flex-1 truncate" title="Only you see this note">
          <span class="font-medium tabular-nums">{{ describeLines(note) }}</span>
          <span class="text-muted-foreground"> · {{ note.resolved ? 'Resolved note' : 'Private note' }}</span>
        </p>
        <Button
          v-if="!note.postedUrl"
          size="xs"
          variant="outline"
          class="mr-1 shrink-0"
          :disabled="posting"
          aria-label="Post to GitHub"
          :title="
            ctx.canPost.value
              ? 'Post this note as a review comment your team can see'
              : 'Add a token in the extension options to post. Opens the line on GitHub instead.'
          "
          @click="post"
        >
          <Spinner v-if="posting" />
          <Send v-else />
          <span class="hidden @sm:inline">Post to GitHub</span>
        </Button>
        <Button
          v-for="action in actions"
          :key="action.label"
          variant="ghost"
          size="icon-xs"
          :class="NOTE_ACTION"
          :title="action.title"
          :aria-label="action.label"
          @click="action.run"
        >
          <component :is="action.icon" />
        </Button>
      </header>
      <div class="flex min-w-0 flex-col gap-1.5 px-3 pb-2.5">
        <CodeQuote v-if="note.quote" :code="note.quote" :filename="note.file" :class="NOTE_QUOTE" />
        <p dir="auto" class="text-[13px] leading-5 break-words whitespace-pre-wrap">{{ note.text }}</p>
        <p v-if="error" class="text-xs text-destructive">{{ error }}</p>
      </div>
    </article>
  </div>
</template>
