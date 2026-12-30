<script setup lang="ts">
import { Info, ListFilter, Palette, Settings2 } from '@lucide/vue'
import { ROW } from '@/components/controls'
import { Badge } from '@/components/ui/badge'
import McpMark from '../../components/McpMark.vue'
import { SETTINGS_TABS, type SettingsTab } from './sections'

const ICONS = { general: Settings2, files: ListFilter, appearance: Palette, ai: McpMark, about: Info }

const { current } = defineProps<{ current: SettingsTab }>()
const emit = defineEmits<{ pick: [id: SettingsTab] }>()
</script>

<template>
  <nav aria-label="Settings" class="flex gap-0.5 overflow-x-auto sm:flex-col sm:overflow-visible">
    <button
      v-for="t in SETTINGS_TABS"
      :key="t.id"
      type="button"
      :class="[
        ROW,
        'h-[34px] shrink-0 gap-2.5 px-2.5 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset max-sm:w-auto',
        current === t.id ? 'ps-chosen font-medium hover:bg-chosen' : '',
      ]"
      :aria-current="current === t.id ? 'true' : undefined"
      @click="emit('pick', t.id)"
    >
      <component :is="ICONS[t.id]" class="size-4 shrink-0" :class="current === t.id ? '' : 'text-muted-foreground'" />{{ t.label
      }}<Badge v-if="t.beta" variant="outline" class="h-4 px-1.5 text-[10px]">Beta</Badge>
    </button>
  </nav>
</template>
