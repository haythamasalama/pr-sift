<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue'
import { Check, ChevronDown, ChevronRight, Plus, Sparkle, X } from '@lucide/vue'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import type { ClaudeContextPart, PrInfo, PrRef } from '@pr-sift/core'
import Modal from '../../components/Modal.vue'
import type { ClaudeEffort, Settings } from '../../lib/types'
import ClaudeConversation from './ClaudeConversation.vue'
import { PR_THREAD, type ClaudeContext, type ClaudePrompt } from './useClaude'
import { EFFORTS, MODELS, modelLabel } from './models'

type ClaudeKey = 'claudeModel' | 'claudeEffort' | 'claudeContext' | 'claudeInstructions'

const { claude, pr, info, parts, settings } = defineProps<{
  claude: ClaudeContext
  pr: PrRef
  info: PrInfo | null
  parts: ClaudeContextPart[]
  settings: Settings
}>()
const emit = defineEmits<{ close: []; change: [key: ClaudeKey, value: Settings[ClaudeKey]] }>()

const conversation = useTemplateRef<InstanceType<typeof ClaudeConversation>>('conversation')
const count = computed(() => claude.threads.value[PR_THREAD]?.messages.length ?? 0)
const busy = computed(() => Boolean(claude.live.value[PR_THREAD]))
const started = computed(() => Boolean(claude.threads.value[PR_THREAD]?.sessionId))

const knowsOpen = shallowRef(false)
const choiceLabel = computed(
  () => `${modelLabel(settings.claudeModel)} · ${EFFORTS.find((e) => e.id === settings.claudeEffort)?.label ?? 'Default'}`,
)
const size = (n: number) => (n < 1000 ? `${n}` : `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`)
const keptCount = computed(() => parts.filter((p) => p.id === 'pr' || settings.claudeContext[p.id]).length)

function toggle(part: ClaudeContextPart, value: boolean) {
  if (part.id === 'pr') return
  emit('change', 'claudeContext', { ...settings.claudeContext, [part.id]: value })
}

const SUGGESTIONS = [
  'Go through my notes one by one',
  'What could break after this merges?',
  'Which cases have no test?',
  'Draft review comments from my notes',
]

const promptView = shallowRef<ClaudePrompt | null>(null)
const promptOpen = shallowRef(false)
async function showPrompt() {
  promptOpen.value = true
  promptView.value = null
  promptView.value = await claude.prompt()
}

const instructionsOpen = shallowRef(false)
const instructionsDraft = shallowRef('')
function editInstructions() {
  instructionsDraft.value = settings.claudeInstructions
  instructionsOpen.value = true
}
function saveInstructions() {
  emit('change', 'claudeInstructions', instructionsDraft.value.trim())
  instructionsOpen.value = false
}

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
      <span v-if="count" class="truncate text-xs text-muted-foreground">{{ count }} message{{ count === 1 ? '' : 's' }}</span>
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

    <div class="flex flex-col gap-2.5 border-b bg-background/40 px-3.5 py-3">
      <div class="flex items-start gap-2.5">
        <Avatar class="mt-0.5 size-5 shrink-0">
          <AvatarImage v-if="info?.authorAvatar" :src="info.authorAvatar" :alt="info?.author ?? ''" />
          <AvatarFallback class="text-[9px]">{{ (info?.author ?? '?').slice(0, 1).toUpperCase() }}</AvatarFallback>
        </Avatar>
        <div class="flex min-w-0 flex-col gap-0.5">
          <p class="line-clamp-2 text-[13px] leading-snug font-semibold">{{ info?.title }}</p>
          <p class="truncate font-mono text-[11px] text-muted-foreground">
            {{ pr.owner }}/{{ pr.repo }}#{{ pr.number }}<template v-if="info?.author"> · {{ info.author }}</template
            ><template v-if="info?.base && info?.head"> · {{ info.base }} ← {{ info.head }}</template>
          </p>
        </div>
      </div>
      <button
        type="button"
        class="flex items-center gap-1.5 self-start text-xs text-muted-foreground hover:text-foreground"
        :aria-expanded="knowsOpen"
        @click="knowsOpen = !knowsOpen"
      >
        <ChevronDown v-if="knowsOpen" class="size-3.5" /><ChevronRight v-else class="size-3.5" />
        What Claude knows
        <span class="tabular-nums">· {{ keptCount }} of {{ parts.length }}</span>
      </button>
      <div v-if="knowsOpen" class="flex flex-col">
        <p v-if="started" class="pb-1.5 text-[11px] text-muted-foreground">Changes apply to the next new chat.</p>
        <label v-for="part in parts" :key="part.id" class="flex h-7 cursor-pointer items-center gap-2 text-xs">
          <Checkbox
            :model-value="part.id === 'pr' || settings.claudeContext[part.id]"
            :disabled="part.id === 'pr'"
            @update:model-value="(v) => toggle(part, v === true)"
          />
          <span class="min-w-0 flex-1 truncate">{{ part.label }}</span>
          <span class="font-mono text-[11px] text-muted-foreground tabular-nums">{{
            part.id === 'pr' ? 'always' : part.id === 'wholeFiles' ? 'loads on send' : size(part.size)
          }}</span>
        </label>
        <div class="flex gap-3 pt-1.5 text-xs">
          <button type="button" class="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline" @click="showPrompt">
            See the exact prompt
          </button>
          <button
            type="button"
            class="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            @click="editInstructions"
          >
            {{ settings.claudeInstructions ? 'Edit your instructions' : 'Add your instructions' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="claude.connection.value === 'checking' && !count" class="flex flex-1 flex-col justify-end gap-2 p-4">
      <Skeleton class="h-3 w-40" />
      <Skeleton class="h-9 w-full" />
      <Skeleton class="h-9 w-full" />
      <Skeleton class="h-9 w-full" />
    </div>

    <div
      v-else-if="
        claude.connection.value === 'missing' || claude.connection.value === 'signed-out' || claude.connection.value === 'signing-in'
      "
      class="flex flex-1 flex-col justify-end gap-3 p-4"
    >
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
          <p class="pb-1 text-[15px] font-semibold">What do you want to check?</p>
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
      <template #input-tools>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="xs" class="mb-0.5 h-7 shrink-0 gap-1 px-2 text-xs" :title="`Model and effort: ${choiceLabel}`"
              >{{ choiceLabel }}<ChevronDown class="size-3"
            /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-72">
            <DropdownMenuLabel class="text-xs text-muted-foreground">Model</DropdownMenuLabel>
            <DropdownMenuItem v-for="m in MODELS" :key="m.id" @select="emit('change', 'claudeModel', m.id)">
              <span :class="m.id === settings.claudeModel ? 'font-medium' : ''">{{ m.label }}</span>
              <span class="ml-auto text-xs text-muted-foreground">{{ m.hint }}</span>
              <Check class="size-3.5" :class="m.id === settings.claudeModel ? '' : 'invisible'" />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel class="text-xs text-muted-foreground">Effort</DropdownMenuLabel>
            <div class="mx-2 mb-2 flex rounded-md border p-0.5 text-xs" role="radiogroup" aria-label="Effort">
              <button
                v-for="e in EFFORTS"
                :key="e.id"
                type="button"
                role="radio"
                :aria-checked="e.id === settings.claudeEffort"
                class="flex-1 rounded-sm py-1"
                :class="
                  e.id === settings.claudeEffort ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
                "
                @click="emit('change', 'claudeEffort', e.id as ClaudeEffort)"
              >
                {{ e.label }}
              </button>
            </div>
            <p class="px-2 pb-1.5 text-[11px] text-muted-foreground">Applies to the next message. Uses your Claude plan.</p>
          </DropdownMenuContent>
        </DropdownMenu>
      </template>
    </ClaudeConversation>

    <Modal
      v-if="promptOpen"
      title="The exact prompt"
      description="What a new chat sends to Claude Code: its instructions, then the first message before your question."
      @close="promptOpen = false"
    >
      <div v-if="!promptView" class="flex flex-col gap-2">
        <Skeleton v-for="i in 8" :key="i" class="h-3" :class="i % 3 ? 'w-full' : 'w-2/3'" />
      </div>
      <div v-else class="flex flex-col gap-4">
        <section class="flex flex-col gap-1.5">
          <h3 class="text-xs font-semibold">Instructions</h3>
          <pre class="rounded-md border bg-muted/40 p-3 font-mono text-[11px] leading-5 whitespace-pre-wrap">{{ promptView.system }}</pre>
        </section>
        <section class="flex flex-col gap-1.5">
          <h3 class="text-xs font-semibold">First message · {{ size(promptView.first.length) }} characters</h3>
          <pre class="max-h-[50vh] overflow-auto rounded-md border bg-muted/40 p-3 font-mono text-[11px] leading-5 whitespace-pre-wrap">{{
            promptView.first
          }}</pre>
        </section>
      </div>
    </Modal>

    <Modal
      v-if="instructionsOpen"
      title="Your instructions for Claude"
      description="Added to every new chat, in every pull request."
      @close="instructionsOpen = false"
    >
      <Textarea
        v-model="instructionsDraft"
        rows="6"
        placeholder="For example: We use Laravel 12 and Pest. Flag missing tests. Answer in Arabic."
        class="text-[13px]"
      />
      <template #footer>
        <div class="flex justify-end gap-2">
          <Button variant="outline" size="sm" @click="instructionsOpen = false">Cancel</Button>
          <Button size="sm" @click="saveInstructions">Save</Button>
        </div>
      </template>
    </Modal>
  </aside>
</template>
