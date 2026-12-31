<script setup lang="ts">
import { computed } from 'vue'
import { ExternalLink, MessageSquare, X } from '@lucide/vue'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Conversation, Thread } from './conversation'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import GithubComment from './GithubComment.vue'
import { plainText, sanitizeHtml } from './sanitize'

const { tab, html, url, conversation } = defineProps<{
  tab: 'description' | 'conversation'
  html?: string
  url: string
  conversation: Conversation | null
  /** The comments are on their way from GitHub. */
  reading?: boolean
}>()
const emit = defineEmits<{ close: []; jump: [thread: Thread] }>()

const LABELS = { description: 'Description', conversation: 'Comments' }
const openSettings = useSettingsOpener()
const description = computed(() => (html ? sanitizeHtml(html) : ''))
const threads = computed(() => [...(conversation?.threads.values() ?? [])].flat())
const total = computed(() => (conversation ? conversation.discussion.length + threads.value.length : 0))
const preview = (thread: Thread) => plainText(thread.comments[0]?.bodyHtml ?? '')
</script>

<template>
  <!-- Opened and closed from the line above it, where both of its parts are named and counted. -->
  <section :aria-label="LABELS[tab]" class="flex max-h-[45vh] min-h-0 items-start border-b bg-background">
    <div v-if="tab === 'description'" class="max-h-[inherit] min-w-0 flex-1 overflow-y-auto p-3">
      <!-- Words keep a line that is easy to read. Pictures, tables and code may take more. -->
      <div v-if="description" class="ps-markdown max-w-4xl [&>:is(p,ul,ol,blockquote)]:max-w-[640px]" v-html="description" />
      <p v-else class="text-xs text-muted-foreground">
        {{ html === undefined ? 'The description could not be read. Open it on GitHub.' : 'No description provided.' }}
      </p>
    </div>

    <div v-else class="max-h-[inherit] min-w-0 flex-1 overflow-y-auto p-3">
      <div v-if="!conversation && reading" role="status" aria-label="Loading comments" class="flex max-w-[640px] flex-col gap-2.5">
        <Skeleton v-for="w in [30, 90, 72]" :key="w" class="h-2.5" :style="{ width: `${w}%` }" />
      </div>
      <div v-else-if="!conversation" class="flex flex-col items-start gap-2 text-xs text-muted-foreground">
        Connect your GitHub account to read the comments here.
        <Button variant="outline" size="sm" @click="openSettings('token')">Connect GitHub</Button>
      </div>
      <p v-else-if="!total" class="text-xs text-muted-foreground">No comments yet.</p>
      <div v-else class="flex max-w-4xl flex-col gap-4">
        <ol v-if="conversation.discussion.length" class="flex flex-col">
          <li v-for="(c, i) in conversation.discussion" :key="c.id" class="relative pb-4 last:pb-0">
            <span v-if="i < conversation.discussion.length - 1" aria-hidden="true" class="absolute top-8 bottom-1 left-3 w-px bg-border" />
            <GithubComment :comment="c" />
          </li>
        </ol>
        <div v-if="threads.length" class="flex flex-col gap-2">
          <h3 class="text-xs font-semibold">On the code</h3>
          <ul class="flex flex-col divide-y rounded-md border">
            <li v-for="t in threads" :key="t.id">
              <button
                type="button"
                class="flex w-full items-start gap-2.5 px-3 py-2 text-left hover:bg-accent"
                :title="`Go to ${t.path}, line ${t.line}`"
                @click="emit('jump', t)"
              >
                <Avatar size="sm" class="mt-0.5">
                  <AvatarImage v-if="t.comments[0]?.avatar" :src="t.comments[0].avatar" alt="" />
                  <AvatarFallback class="text-[10px] uppercase">{{ t.comments[0]?.author.slice(0, 2) }}</AvatarFallback>
                </Avatar>
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-mono text-[11px] text-muted-foreground">{{ t.path }}:{{ t.line }}</span>
                  <span class="line-clamp-2 text-xs"
                    ><span class="font-semibold">{{ t.comments[0]?.author }}</span> {{ preview(t) }}</span
                  >
                </span>
                <span class="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground"
                  ><MessageSquare class="size-3" />{{ t.comments.length }}</span
                >
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-0.5 p-2 text-muted-foreground">
      <Button variant="ghost" size="icon-sm" as-child title="Open the conversation on GitHub" aria-label="Open the conversation on GitHub">
        <a :href="url" target="_blank" rel="noreferrer"><ExternalLink /></a>
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Close" title="Close" @click="emit('close')"><X /></Button>
    </div>
  </section>
</template>
