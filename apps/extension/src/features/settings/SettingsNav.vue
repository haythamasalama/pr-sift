<script setup lang="ts">
import { ArrowUpRight, FolderTree, Palette, Settings2, Sparkles } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import BrandIcon from '../../components/BrandIcon.vue'
import McpMark from '../../components/McpMark.vue'
import { openPage } from '../../lib/extension'
import { WEBSITE_URL } from '../../lib/links'
import { SETTINGS_TABS, type SettingsTab } from './sections'

const ICONS = { general: Settings2, files: FolderTree, appearance: Palette, ai: McpMark, about: BrandIcon }

// On the settings page the bar at the top already has What's new.
const { current, page = false } = defineProps<{ current: SettingsTab; page?: boolean }>()
const emit = defineEmits<{ pick: [id: SettingsTab] }>()
</script>

<template>
  <nav aria-label="Settings" class="flex gap-1 overflow-x-auto sm:flex-col sm:overflow-visible">
    <Button
      v-for="t in SETTINGS_TABS"
      :key="t.id"
      variant="ghost"
      class="shrink-0 justify-start gap-2.5 px-2.5"
      :class="current === t.id ? 'bg-foreground/10 text-foreground hover:bg-foreground/10' : 'text-muted-foreground'"
      :aria-current="current === t.id ? 'true' : undefined"
      @click="emit('pick', t.id)"
    >
      <component :is="ICONS[t.id]" class="size-4" />{{ t.label
      }}<Badge v-if="t.beta" variant="outline" class="h-4 px-1.5 text-[10px]">Beta</Badge>
    </Button>
    <div class="flex shrink-0 gap-1 sm:mt-auto sm:flex-col sm:pt-6">
      <Button v-if="!page" variant="ghost" class="justify-start gap-2.5 px-2.5 text-muted-foreground" @click="openPage('whats-new')">
        <Sparkles class="size-4" /> What’s new
      </Button>
      <Button as-child variant="ghost" class="justify-start gap-2.5 px-2.5 text-muted-foreground">
        <a :href="WEBSITE_URL" target="_blank" rel="noopener noreferrer"><ArrowUpRight class="size-4" /> Website</a>
      </Button>
    </div>
  </nav>
</template>
