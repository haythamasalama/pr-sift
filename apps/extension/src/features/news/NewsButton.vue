<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { openPage } from '../../lib/extension'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import type { NewsItem } from './news'
import NewsArt from './NewsArt.vue'
import { useNews } from './useNews'

const { narrow = false, side = 'bottom' } = defineProps<{
  /** No room for its name, so the version stands alone. */
  narrow?: boolean
  /** Where its card opens. */
  side?: 'top' | 'bottom'
}>()

const openSettings = useSettingsOpener()
const { version, news, fresh, unannounced, markSeen, markShown } = useNews()
const open = shallowRef(false)
const byHand = shallowRef(false)
const label = computed(() => `What’s new in PR Sift ${version}${fresh.value ? ', not read yet' : ''}`)

// With PR Sift opening by itself, the button on GitHub's page and its card are never seen, so the card comes up here, once.
watch(
  unannounced,
  (waiting) => {
    if (!waiting) return
    open.value = true
    void markShown()
  },
  { immediate: true },
)

// Opened on purpose and closed is read. A card that came up by itself and was clicked away leaves its mark in the bar.
function onOpen(next: boolean) {
  // With nothing to show in a card, the page tells it.
  if (next && !news.value.length) return readAll()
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
  <Popover :open="open" @update:open="onOpen">
    <PopoverTrigger as-child>
      <!-- The same words and version as at the foot of Settings. -->
      <Button
        variant="ghost"
        class="h-8 shrink-0 gap-2 px-2 text-[13px] font-normal text-muted-foreground hover:text-foreground"
        :aria-label="label"
        :title="narrow ? 'What’s new' : undefined"
        data-news-button
      >
        <template v-if="!narrow">What’s new</template>
        <span
          class="relative inline-flex h-[18px] items-center rounded-[min(var(--radius),6px)] bg-(--count) px-1.5 font-sans text-[11px] leading-none font-(--count-weight) tracking-normal text-(--count-ink) tabular-nums"
        >
          {{ version }}
          <span
            v-if="fresh"
            data-news-dot
            class="absolute -top-[3px] -right-[3px] size-2 rounded-full bg-(--link,var(--primary)) ring-2 ring-toolbar"
          />
        </span>
      </Button>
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
