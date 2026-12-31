<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { Sparkles } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { openPage } from '../../lib/extension'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import type { NewsItem } from './news'
import NewsArt from './NewsArt.vue'
import { useNews } from './useNews'

const {
  narrow = false,
  named = false,
  onlyNew = false,
  side = 'bottom',
} = defineProps<{
  /** No room for words beside the icon. */
  narrow?: boolean
  /** Its name stands beside the icon even when there is nothing new. */
  named?: boolean
  /** Shown only while an update has something to say. The way to older news is in Settings then. */
  onlyNew?: boolean
  /** Where its card opens. */
  side?: 'top' | 'bottom'
}>()

const openSettings = useSettingsOpener()
const { news, unannounced, markSeen, markShown } = useNews()
const open = shallowRef(false)
const byHand = shallowRef(false)
const label = computed(() => (news.value.length === 1 ? `New: ${news.value[0]!.name}` : `${news.value.length} new things`))

// With PR Sift opening by itself, the button on GitHub's page and its card are never seen, so the card comes up here, once.
watch(
  unannounced,
  (fresh) => {
    if (!fresh) return
    open.value = true
    void markShown()
  },
  { immediate: true },
)

// Opened on purpose and closed is read. A card that came up by itself and was clicked away leaves its mark in the bar.
function onOpen(next: boolean) {
  open.value = next
  if (next) byHand.value = true
  else if (byHand.value) void markSeen()
}

function act(item: NewsItem) {
  open.value = false
  void markSeen()
  if ('settings' in item.action) openSettings(item.action.settings)
}

function readAll() {
  open.value = false
  void markSeen()
  openPage('whats-new')
}
</script>

<template>
  <Button
    v-if="!news.length && !onlyNew"
    variant="ghost"
    :size="named ? 'default' : 'icon'"
    class="h-8 shrink-0 text-muted-foreground"
    :class="named ? 'gap-2 px-2 text-[13px] font-normal' : 'w-8'"
    :title="named ? undefined : 'What’s new in PR Sift'"
    aria-label="What’s new"
    @click="openPage('whats-new')"
  >
    <Sparkles /><template v-if="named">What’s new</template>
  </Button>
  <Popover v-else-if="news.length" :open="open" @update:open="onOpen">
    <PopoverTrigger as-child>
      <button
        type="button"
        class="news-button inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-foreground px-2.5 text-xs font-medium text-background"
        :aria-label="label"
        data-news-button
      >
        <Sparkles class="size-3.5" aria-hidden="true" /> <span v-if="!narrow">{{ label }}</span>
      </button>
    </PopoverTrigger>
    <PopoverContent
      :side="side"
      :align="side === 'top' ? 'start' : 'end'"
      :side-offset="10"
      class="max-h-[80vh] w-80 gap-4 overflow-y-auto p-3"
      @open-auto-focus.prevent
    >
      <article v-for="item in news" :key="item.id" class="flex flex-col gap-2.5">
        <NewsArt :id="item.id" />
        <div class="flex items-end gap-3 px-1">
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 class="text-sm font-semibold">{{ item.name }}</h2>
            <p class="text-xs leading-[18px] text-muted-foreground">{{ item.text }}</p>
          </div>
          <Button v-if="'href' in item.action" as-child size="sm" class="shrink-0">
            <a :href="item.action.href" @click="act(item)">{{ item.action.label }}</a>
          </Button>
          <Button v-else size="sm" class="shrink-0" @click="act(item)">{{ item.action.label }}</Button>
        </div>
      </article>
      <Button variant="outline" size="sm" class="w-full" @click="readAll">Read everything that’s new</Button>
    </PopoverContent>
  </Popover>
</template>
