<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { ArrowUp, Check, Copy, NotebookPen, Square } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { describeLines } from '@pr-sift/core'
import type { Note } from '../../lib/types'
import { useNotesContext } from '../notes/useNotes'
import Markdown from './Markdown.vue'
import { NOTE_QUESTION, type ClaudeContext, type ClaudeMessage } from './useClaude'

const {
  claude,
  thread,
  about,
  compact = false,
  placeholder = 'Ask about this pull request',
} = defineProps<{ claude: ClaudeContext; thread: string; about?: Note; compact?: boolean; placeholder?: string }>()

const notes = useNotesContext()
const messages = computed(() => claude.threads.value[thread]?.messages ?? [])
const live = computed(() => claude.live.value[thread] ?? null)
const draft = shallowRef('')
const scroller = useTemplateRef<HTMLElement>('scroller')
const input = useTemplateRef<HTMLTextAreaElement>('input')

const noteOf = (id: string | undefined) => (id ? notes.notes.value.find((n) => n.id === id) : undefined)

// In a note's thread an empty first message sends the note as it is.
const noteFirst = computed(() => Boolean(about) && !messages.value.length)
function send(text = draft.value) {
  const question = text.trim() || (noteFirst.value ? NOTE_QUESTION : '')
  if (!question || live.value) return
  // In a note's thread the note goes with the first question; later ones continue the same session.
  void claude.send(thread, question, noteFirst.value ? about : undefined)
  draft.value = ''
}
const NOTE_SUGGESTIONS = ['Is this a real problem?', 'Suggest a fix', 'Write it as a review comment']
defineExpose({ send, focus: () => input.value?.focus() })

function onKey(e: KeyboardEvent) {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return
  e.preventDefault()
  send()
}

// The note this thread is about, else the note the question was asked about.
function targetNote(message: ClaudeMessage): Note | undefined {
  if (about) return notes.notes.value.find((n) => n.id === about.id)
  const index = messages.value.indexOf(message)
  for (let i = index - 1; i >= 0; i--) if (messages.value[i]!.role === 'you') return noteOf(messages.value[i]!.noteId)
  return undefined
}

const added = shallowRef('')
async function addToNote(message: ClaudeMessage) {
  const note = targetNote(message)
  if (!note) return
  await notes.update(note.id, { text: `${note.text}\n\n${message.text.trim()}` })
  added.value = message.id
}

const copied = shallowRef('')
async function copy(message: ClaudeMessage) {
  await navigator.clipboard.writeText(message.text)
  copied.value = message.id
  setTimeout(() => copied.value === message.id && (copied.value = ''), 1500)
}

watch(
  () => [messages.value.length, live.value?.text.length],
  async () => {
    await nextTick()
    const el = scroller.value
    if (el) el.scrollTop = el.scrollHeight
  },
  { immediate: true },
)
</script>

<template>
  <div class="flex min-h-0 flex-col" :class="compact ? 'gap-2' : 'flex-1'">
    <div
      ref="scroller"
      class="flex min-h-0 flex-col gap-4"
      :class="compact ? 'max-h-[28rem] overflow-auto' : 'flex-1 overflow-auto px-4 py-4'"
    >
      <slot v-if="!messages.length && !live" name="empty" />
      <template v-for="message in messages" :key="message.id">
        <div v-if="message.role === 'you'" class="flex max-w-[88%] flex-col gap-2 self-end rounded-lg bg-muted px-3 py-2 text-[13px]">
          <div v-if="!about && noteOf(message.noteId)" class="rounded-md border border-attention/40 bg-attention/10 px-2 py-1.5 text-xs">
            <div class="font-mono text-[11px] text-attention">
              {{ noteOf(message.noteId)!.file.split('/').pop() }} · {{ describeLines(noteOf(message.noteId)!) }}
            </div>
            <div class="line-clamp-3 whitespace-pre-wrap">{{ noteOf(message.noteId)!.text }}</div>
          </div>
          <div class="whitespace-pre-wrap">{{ message.text }}</div>
        </div>
        <div v-else-if="message.problem" class="rounded-md border px-3 py-2 text-xs text-muted-foreground" role="status">
          {{
            message.problem === 'limit'
              ? 'You reached your Claude usage limit. ' + message.text
              : message.problem === 'auth'
                ? 'Claude Code is signed out. Sign in again from the Claude panel.'
                : message.problem === 'missing'
                  ? 'Claude Code isn’t connected.'
                  : message.text
          }}
        </div>
        <div v-else class="group/answer flex flex-col gap-1.5">
          <Markdown :text="message.text" />
          <div class="flex items-center gap-1 opacity-70 transition-opacity group-hover/answer:opacity-100">
            <Button v-if="targetNote(message)" variant="outline" size="xs" class="h-6 text-xs" @click="addToNote(message)">
              <Check v-if="added === message.id" /><NotebookPen v-else />
              {{ added === message.id ? 'Added' : 'Add to my note' }}
            </Button>
            <Button variant="ghost" size="icon-xs" :aria-label="copied === message.id ? 'Copied' : 'Copy'" @click="copy(message)">
              <Check v-if="copied === message.id" /><Copy v-else />
            </Button>
          </div>
        </div>
      </template>
      <div v-if="live" class="flex flex-col gap-2" aria-live="polite">
        <Markdown v-if="live.text" :text="live.text" />
        <div v-else class="flex flex-col gap-2 pt-1" aria-label="Claude is thinking">
          <Skeleton class="h-2.5 w-[94%]" />
          <Skeleton class="h-2.5 w-[86%]" />
          <Skeleton class="h-2.5 w-[60%]" />
        </div>
      </div>
    </div>

    <div :class="compact ? '' : 'border-t px-3 pt-2.5 pb-3'">
      <slot name="above-input" />
      <div v-if="noteFirst && !live" class="flex flex-wrap gap-1.5 pb-2">
        <Button v-for="s in NOTE_SUGGESTIONS" :key="s" variant="outline" size="xs" class="h-6 text-xs font-normal" @click="send(s)">{{
          s
        }}</Button>
      </div>
      <div class="flex items-end gap-2 rounded-lg border bg-background px-3 py-1.5 focus-within:border-ring">
        <textarea
          ref="input"
          v-model="draft"
          :rows="compact ? 1 : 2"
          :placeholder="placeholder"
          aria-label="Message Claude"
          class="field-sizing-content max-h-40 min-h-7 flex-1 resize-none bg-transparent py-1 text-[13px] outline-none placeholder:text-muted-foreground"
          @keydown="onKey"
        />
        <slot name="input-tools" />
        <Button v-if="live" size="icon-sm" class="mb-0.5 size-7 shrink-0" aria-label="Stop" title="Stop" @click="claude.stop(thread)"
          ><Square class="fill-current"
        /></Button>
        <Button
          v-else
          size="icon-sm"
          class="mb-0.5 size-7 shrink-0"
          aria-label="Send"
          :disabled="!draft.trim() && !noteFirst"
          @click="send()"
          ><ArrowUp
        /></Button>
      </div>
    </div>
  </div>
</template>
