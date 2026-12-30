<script setup lang="ts">
import { ArrowUpRight, Sparkles } from '@lucide/vue'
import { ROW } from '@/components/controls'
import { Badge } from '@/components/ui/badge'
import { openPage } from '../../lib/extension'
import { WEBSITE_URL } from '../../lib/links'
import { SECTION_ICONS } from './sectionIcons'
import { SETTINGS_TABS, type SettingsTab } from './sections'

const { current } = defineProps<{ current: SettingsTab }>()
const emit = defineEmits<{ pick: [id: SettingsTab] }>()

const ITEM = [
  ROW,
  'h-[34px] shrink-0 gap-2.5 px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset max-sm:w-auto',
]
</script>

<template>
  <nav aria-label="Settings" class="flex gap-0.5 overflow-x-auto sm:flex-1 sm:flex-col sm:overflow-visible">
    <button
      v-for="t in SETTINGS_TABS"
      :key="t.id"
      type="button"
      :class="[ITEM, current === t.id ? 'ps-chosen font-medium hover:bg-chosen' : '']"
      :aria-current="current === t.id ? 'true' : undefined"
      @click="emit('pick', t.id)"
    >
      <component :is="SECTION_ICONS[t.id]" class="size-4 shrink-0" :class="current === t.id ? '' : 'text-muted-foreground'" />{{ t.label
      }}<Badge v-if="t.beta" variant="outline" class="h-4 px-1.5 text-[10px]">Beta</Badge>
    </button>
    <div class="flex shrink-0 gap-0.5 sm:mt-auto sm:flex-col sm:pt-6">
      <button type="button" :class="ITEM" @click="openPage('whats-new')">
        <Sparkles class="size-4 shrink-0 text-muted-foreground" />What’s new
      </button>
      <a :href="WEBSITE_URL" target="_blank" rel="noopener noreferrer" :class="ITEM">
        <ArrowUpRight class="size-4 shrink-0 text-muted-foreground" />Website
      </a>
    </div>
  </nav>
</template>
