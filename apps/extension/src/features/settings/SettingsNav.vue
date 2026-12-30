<script setup lang="ts">
import { ArrowUpRight, FolderTree, Palette, Settings2 } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import BrandIcon from '../../components/BrandIcon.vue'
import McpMark from '../../components/McpMark.vue'
import { WEBSITE_URL } from '../../lib/links'
import { CHANGELOG_URL } from '../../lib/updates'
import { SETTINGS_TABS, type SettingsTab } from './sections'

const ICONS = { general: Settings2, files: FolderTree, appearance: Palette, ai: McpMark, about: BrandIcon }
const LINKS = [
  { label: 'Website', href: WEBSITE_URL },
  { label: 'What’s new', href: CHANGELOG_URL },
]

const { current } = defineProps<{ current: SettingsTab }>()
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
      <Button v-for="link in LINKS" :key="link.label" as-child variant="ghost" class="justify-start gap-1.5 px-2.5 text-muted-foreground">
        <a :href="link.href" target="_blank" rel="noopener noreferrer">{{ link.label }} <ArrowUpRight class="size-3.5" /></a>
      </Button>
    </div>
  </nav>
</template>
