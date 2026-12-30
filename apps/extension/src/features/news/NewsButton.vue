<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import type { NewsItem } from './news'
import NewsArt from './NewsArt.vue'
import { useNews } from './useNews'

const openSettings = useSettingsOpener()
const { news, markSeen } = useNews()
const open = shallowRef(false)
const label = computed(() => (news.value.length === 1 ? `New: ${news.value[0]!.name}` : `${news.value.length} new`))

// Read once is enough. The word leaves with its card, and stays as its anchor until then.
function onOpen(next: boolean) {
  open.value = next
  if (!next) void markSeen(news.value.map((item) => item.id))
}

function act(item: NewsItem) {
  onOpen(false)
  if ('settings' in item.action) openSettings(item.action.settings)
}
</script>

<template>
  <Popover v-if="news.length" :open="open" @update:open="onOpen">
    <PopoverTrigger as-child>
      <Button variant="ghost" class="shrink-0 gap-2 px-2 text-xs" data-news-button>
        <span class="size-2 rounded-full bg-attention" aria-hidden="true" /> {{ label }}
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" :side-offset="8" class="max-h-[80vh] w-80 gap-4 overflow-y-auto p-3">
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
    </PopoverContent>
  </Popover>
</template>
