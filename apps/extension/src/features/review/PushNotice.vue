<script setup lang="ts">
import { computed } from 'vue'
import { ListFilter, RefreshCw, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'

export interface IncomingPush {
  /** New commits since the version on screen, when the commit list can be read. */
  commits?: number
  author?: string
  when?: string
  /** What a refresh will change, once the new version has loaded. */
  files?: { changed: number; added: number; removed: number; viewedChanged: number }
}

export interface AfterRefresh {
  updated: number
  added: number
  removed: number
}

const {
  incoming = null,
  after = null,
  refreshing = false,
  onlyUpdated = false,
} = defineProps<{
  incoming?: IncomingPush | null
  after?: AfterRefresh | null
  refreshing?: boolean
  onlyUpdated?: boolean
}>()
const emit = defineEmits<{ refresh: []; showOnly: []; next: []; dismiss: [] }>()

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const headline = computed(() => {
  if (!incoming?.commits) return 'New changes were pushed'
  return `${plural(incoming.commits, 'new commit')}`
})
const byline = computed(() => {
  if (!incoming?.commits) return ''
  return [incoming.author && `pushed by ${incoming.author}`, incoming.when].filter(Boolean).join(' · ')
})
const detail = computed(() => {
  const f = incoming?.files
  if (!f) return 'Refresh to see them. Your viewed marks stay as they are until you do.'
  const touched = f.changed + f.added + f.removed
  const files = touched ? `${plural(touched, 'file')} changed` : 'No file changes'
  const seen = f.viewedChanged ? `, ${f.viewedChanged === touched ? 'all' : f.viewedChanged} of them you already viewed` : ''
  return `${files}${seen}. Your marks stay until you refresh.`
})
const afterText = computed(() => {
  const a = after
  if (!a) return ''
  const parts = [
    a.updated && `${plural(a.updated, 'file')} changed since you viewed ${a.updated === 1 ? 'it' : 'them'}`,
    a.added && plural(a.added, 'new file'),
    a.removed && `${a.removed} removed`,
  ].filter(Boolean)
  return parts.length ? parts.join(', ') + '.' : 'Nothing you viewed changed.'
})
const hasUpdated = computed(() => (after?.updated ?? 0) + (after?.added ?? 0) > 0)
</script>

<template>
  <div v-if="incoming" role="status" class="flex items-center gap-3 border-b border-attention/35 bg-attention/10 px-3 py-2 text-xs sm:px-4">
    <RefreshCw class="size-4 shrink-0 text-attention" :class="refreshing ? 'animate-spin' : ''" aria-hidden="true" />
    <div class="min-w-0 flex-1 leading-5">
      <p>
        <span class="font-medium text-foreground">{{ headline }}</span>
        <template v-if="byline"
          >{{ ' ' }}<span class="text-muted-foreground">{{ byline }}</span></template
        >
      </p>
      <p class="text-muted-foreground">{{ detail }}</p>
    </div>
    <Button
      size="sm"
      class="shrink-0 gap-2 bg-attention text-background hover:bg-attention/90"
      :disabled="refreshing"
      aria-keyshortcuts="R"
      @click="emit('refresh')"
    >
      Refresh
      <kbd class="rounded-[3px] border border-current/40 px-1 font-sans text-[10px] leading-4 opacity-80">R</kbd>
    </Button>
  </div>

  <div v-else-if="after" role="status" class="flex items-center gap-3 border-b bg-sidebar px-3 py-2 text-xs sm:px-4">
    <RefreshCw class="size-4 shrink-0 text-attention" aria-hidden="true" />
    <p class="min-w-0 flex-1 leading-5">
      <span class="font-medium text-foreground">Up to date.</span>
      {{ ' ' }}<span class="text-muted-foreground">{{ afterText }}</span>
    </p>
    <template v-if="hasUpdated">
      <Button size="sm" variant="outline" class="shrink-0" :aria-pressed="onlyUpdated" @click="emit('showOnly')">
        <ListFilter /> {{ onlyUpdated ? 'Show all files' : 'Show only these' }}
      </Button>
      <Button size="sm" variant="outline" class="shrink-0 gap-2" aria-keyshortcuts="U" @click="emit('next')">
        Next updated
        <kbd class="rounded-[3px] border px-1 font-sans text-[10px] leading-4 text-muted-foreground">U</kbd>
      </Button>
    </template>
    <Button variant="ghost" size="icon-sm" class="shrink-0" aria-label="Close" @click="emit('dismiss')"><X /></Button>
  </div>
</template>
