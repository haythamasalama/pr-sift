<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import { CircleCheck, Lock, Pencil, RotateCcw, Send, Sparkle, Trash2 } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useNotesContext } from './useNotes'
import { describeLines, lineText, startOf, type LineRange } from '@pr-sift/core'
import type { DiffRow, Note } from '../../lib/types'
import NoteEditor from './NoteEditor.vue'
import CodeQuote from './CodeQuote.vue'
import ClaudeConversation from '../claude/ClaudeConversation.vue'
import { noteThread, useClaudeContext } from '../claude/useClaude'

const { note, rows } = defineProps<{ note: Note; rows?: DiffRow[] }>()
const emit = defineEmits<{ range: [range: LineRange | null] }>()
const ctx = useNotesContext()
const editing = shallowRef(false)
const posting = shallowRef(false)
const error = shallowRef('')

const claude = useClaudeContext()
const thread = noteThread(note.id)
const replies = computed(() => claude?.threads.value[thread]?.messages.filter((m) => m.role === 'claude').length ?? 0)
const discussing = shallowRef(Boolean(claude?.opened.value.has(thread)))
watch(
  () => claude?.opened.value.has(thread),
  (open) => open && (discussing.value = true),
)
const discussion = useTemplateRef<InstanceType<typeof ClaudeConversation>>('discussion')
async function toggleDiscussion() {
  discussing.value = !discussing.value
  if (!discussing.value || !claude) return
  if (claude.connection.value !== 'ready') void claude.check()
  await nextTick()
  discussion.value?.focus()
}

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

async function post() {
  if (!ctx.canPost.value) return ctx.openOnGithub(note)
  posting.value = true
  error.value = ''
  try {
    await ctx.post(note)
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    posting.value = false
  }
}
</script>

<template>
  <NoteEditor
    v-if="editing"
    :quote="note.quote"
    :initial="note.text"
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
    class="@container flex flex-col gap-1 border-y border-attention/50 bg-attention/10 px-3 py-2 font-sans"
    :class="note.resolved ? 'opacity-60' : ''"
  >
    <div class="flex min-h-6 items-center gap-2">
      <Lock class="size-3.5 shrink-0 text-attention" />
      <p class="min-w-0 flex-1 truncate text-[11px] font-medium text-attention">{{ describeLines(note) }}</p>
      <TooltipProvider :delay-duration="300">
        <div class="flex shrink-0 items-center gap-1">
          <Button
            v-if="!note.postedUrl"
            size="xs"
            variant="outline"
            class="mr-1 shrink-0 border-attention/40 bg-transparent text-attention hover:bg-attention/15 hover:text-attention dark:border-attention/40 dark:bg-transparent dark:hover:bg-attention/15"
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
            v-if="claude"
            size="xs"
            variant="outline"
            class="mr-1 shrink-0 border-attention/40 bg-transparent text-attention hover:bg-attention/15 hover:text-attention dark:border-attention/40 dark:bg-transparent dark:hover:bg-attention/15"
            :aria-expanded="discussing"
            aria-label="Discuss with Claude"
            title="Discuss this note with Claude"
            @click="toggleDiscussion"
          >
            <Sparkle class="fill-claude text-claude" />
            <span class="hidden @sm:inline">{{ replies && !discussing ? `Discussed · ${replies}` : 'Discuss' }}</span>
          </Button>
          <Tooltip>
            <TooltipTrigger as-child>
              <Button
                variant="ghost"
                size="icon-xs"
                :aria-label="note.resolved ? 'Reopen note' : 'Mark note as resolved'"
                @click="ctx.update(note.id, { resolved: !note.resolved })"
              >
                <RotateCcw v-if="note.resolved" /><CircleCheck v-else />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{{ note.resolved ? 'Reopen' : 'Resolve' }}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger as-child>
              <Button variant="ghost" size="icon-xs" aria-label="Edit note" @click="startEditing"><Pencil /></Button>
            </TooltipTrigger>
            <TooltipContent>Edit</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger as-child>
              <Button variant="ghost" size="icon-xs" aria-label="Delete note" @click="ctx.remove(note.id)"><Trash2 /></Button>
            </TooltipTrigger>
            <TooltipContent>Delete</TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    </div>
    <div class="min-w-0 pl-[22px]">
      <CodeQuote
        v-if="note.quote"
        :code="note.quote"
        :filename="note.file"
        class="mb-1 truncate border-l-2 border-attention pl-2 text-[11px] whitespace-pre"
      />
      <p class="text-xs whitespace-pre-wrap text-foreground">{{ note.text }}</p>
      <p v-if="error" class="mt-1 text-[11px] text-destructive">{{ error }}</p>
    </div>
    <div v-if="claude && discussing" class="mt-1 ml-[22px] border-t border-attention/25 pt-2.5">
      <p v-if="claude.connection.value === 'missing'" class="text-xs text-muted-foreground">
        Claude Code isn’t connected. Open the Claude panel to set it up.
      </p>
      <p
        v-else-if="claude.connection.value === 'signed-out' || claude.connection.value === 'signing-in'"
        class="text-xs text-muted-foreground"
      >
        Sign in to Claude Code from the Claude panel first.
      </p>
      <ClaudeConversation
        v-else
        ref="discussion"
        :claude="claude"
        :thread="thread"
        :about="note"
        compact
        placeholder="Ask Claude about this note, or press Enter to send the note as is"
      />
    </div>
  </div>
</template>
