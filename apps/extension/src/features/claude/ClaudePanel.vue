<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import { Check, ChevronDown, Plus, Sparkle, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import type { Settings } from '../../lib/types'
import ClaudeConversation from './ClaudeConversation.vue'
import { PR_THREAD, type ClaudeContext } from './useClaude'

const { claude, noteCount, fileCount, commentCount, hasDescription } = defineProps<{
  claude: ClaudeContext
  noteCount: number
  fileCount: number
  commentCount: number
  hasDescription: boolean
}>()
const emit = defineEmits<{ close: [] }>()
const model = defineModel<Settings['claudeModel']>('model', { required: true })

const MODELS: { id: Settings['claudeModel']; label: string }[] = [
  { id: '', label: 'Default' },
  { id: 'opus', label: 'Opus' },
  { id: 'sonnet', label: 'Sonnet' },
  { id: 'haiku', label: 'Haiku' },
]
const modelLabel = computed(() => MODELS.find((m) => m.id === model.value)?.label ?? 'Default')

const conversation = useTemplateRef<InstanceType<typeof ClaudeConversation>>('conversation')
const count = computed(() => claude.threads.value[PR_THREAD]?.messages.length ?? 0)
const busy = computed(() => Boolean(claude.live.value[PR_THREAD]))

const SUGGESTIONS = [
  'Go through my notes one by one',
  'What could break after this merges?',
  'Which cases have no test?',
  'Draft review comments from my notes',
]

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

onMounted(() => {
  if (claude.connection.value !== 'ready') void claude.check()
})
defineExpose({ focus: () => conversation.value?.focus() })
</script>

<template>
  <aside class="flex min-h-0 flex-col bg-sidebar" aria-label="Claude">
    <div class="flex h-11 shrink-0 items-center gap-2 border-b pr-2 pl-3.5">
      <Sparkle class="size-4 fill-claude text-claude" />
      <span class="text-sm font-semibold">Claude</span>
      <span class="truncate text-xs text-muted-foreground">This PR{{ count ? ` · ${plural(count, 'message')}` : '' }}</span>
      <span class="flex-1" />
      <Button
        v-if="count"
        variant="ghost"
        size="icon-sm"
        class="size-7 text-muted-foreground"
        title="New chat"
        aria-label="New chat"
        :disabled="busy"
        @click="claude.clear(PR_THREAD)"
        ><Plus
      /></Button>
      <Button
        variant="ghost"
        size="icon-sm"
        class="size-7 text-muted-foreground"
        title="Close (⌘J)"
        aria-label="Close Claude"
        @click="emit('close')"
        ><X
      /></Button>
    </div>

    <div v-if="claude.connection.value === 'checking'" class="flex flex-1 flex-col justify-end gap-2 p-4">
      <Skeleton class="h-3 w-40" />
      <Skeleton class="h-9 w-full" />
      <Skeleton class="h-9 w-full" />
      <Skeleton class="h-9 w-full" />
    </div>

    <div v-else-if="claude.connection.value !== 'ready'" class="flex flex-1 flex-col justify-end gap-3 p-4">
      <div class="flex flex-col gap-2 rounded-lg border bg-background p-4 text-[13px]">
        <template v-if="claude.connection.value === 'missing'">
          <p class="font-semibold">Claude Code isn’t connected</p>
          <p class="text-muted-foreground">PR Sift talks to Claude Code on this computer, signed in with your Claude plan.</p>
          <Button size="sm" class="self-start" @click="claude.check()">Try again</Button>
        </template>
        <template v-else-if="claude.connection.value === 'signed-out'">
          <p class="font-semibold">Sign in to Claude Code</p>
          <p class="text-muted-foreground">Anthropic’s sign-in page opens once. Answers then use your Claude plan.</p>
          <Button size="sm" class="self-start" @click="claude.signIn()">Sign in</Button>
        </template>
        <template v-else>
          <p class="font-semibold">Finish signing in</p>
          <p class="text-muted-foreground">Finish in the page that opened, then come back here.</p>
          <Button size="sm" variant="outline" class="self-start" @click="claude.check()">I’ve signed in</Button>
        </template>
      </div>
    </div>

    <ClaudeConversation v-else ref="conversation" :claude="claude" :thread="PR_THREAD">
      <template #empty>
        <div class="mt-auto flex flex-col gap-2">
          <p class="text-[15px] font-semibold">What do you want to check?</p>
          <p class="pb-2 text-[13px] text-muted-foreground">
            Claude sees the diff{{ noteCount ? `, your ${plural(noteCount, 'note')}` : ''
            }}{{ hasDescription ? ' and the description' : '' }}.
          </p>
          <Button
            v-for="s in SUGGESTIONS"
            :key="s"
            variant="outline"
            class="h-auto justify-start py-2 text-left font-normal whitespace-normal"
            @click="conversation?.send(s)"
            >{{ s }}</Button
          >
        </div>
      </template>
      <template #above-input>
        <div class="flex flex-wrap gap-1.5 pb-2 text-[11px] text-muted-foreground">
          <span v-if="noteCount" class="flex h-5 items-center gap-1.5 rounded-sm border px-1.5"
            ><span class="size-1.5 rounded-full bg-attention" />{{ plural(noteCount, 'note') }}</span
          >
          <span class="flex h-5 items-center rounded-sm border px-1.5">{{ plural(fileCount, 'file') }}</span>
          <span v-if="hasDescription" class="flex h-5 items-center rounded-sm border px-1.5">Description</span>
          <span v-if="commentCount" class="flex h-5 items-center rounded-sm border px-1.5">{{ plural(commentCount, 'comment') }}</span>
        </div>
      </template>
      <template #input-tools>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="ghost" size="xs" class="mb-0.5 h-7 shrink-0 gap-1 px-1.5 text-xs text-muted-foreground"
              >{{ modelLabel }}<ChevronDown class="size-3"
            /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-40">
            <DropdownMenuLabel class="text-xs">Model</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem v-for="m in MODELS" :key="m.id" @select="model = m.id">
              {{ m.label }}<Check v-if="m.id === model" class="ml-auto" />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </template>
    </ClaudeConversation>
  </aside>
</template>
