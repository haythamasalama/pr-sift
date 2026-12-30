<script setup lang="ts">
import { Settings } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import McpMark from '../../components/McpMark.vue'
import NewsButton from '../news/NewsButton.vue'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import StartButton from '../start/StartButton.vue'
import { useUpdates } from '../updates/useUpdates'
import AppearanceMenu from './AppearanceMenu.vue'

const {
  narrow = false,
  side = false,
  reviewing = false,
} = defineProps<{
  /** No room for a word beside an icon, or for the tabs on the side. */
  narrow?: boolean
  /** At the foot of the tabs on the side. */
  side?: boolean
  /** A review is on screen, where the first steps are tried. */
  reviewing?: boolean
}>()

const { ready: updateReady } = useUpdates()
const openSettings = useSettingsOpener()
</script>

<template>
  <StartButton v-if="reviewing" :class="side ? 'w-full justify-start' : ''" />
  <NewsButton :narrow="narrow" :side="side ? 'top' : 'bottom'" />
  <Button
    variant="ghost"
    class="h-8 gap-2 text-[13px] font-normal [&_svg:not([class*=size-])]:size-4"
    :class="narrow || side ? 'w-8 px-0 text-muted-foreground' : 'px-[11px]'"
    title="Connect your AI"
    aria-label="MCP, connect your AI"
    @click="openSettings('ai')"
  >
    <McpMark /><span v-if="!narrow && !side">MCP</span>
  </Button>
  <AppearanceMenu :places="!narrow" :side="side ? 'top' : 'bottom'" />
  <Button
    variant="ghost"
    size="icon"
    class="relative size-8 text-muted-foreground"
    :aria-label="updateReady ? 'Settings, update ready' : 'Settings'"
    :title="updateReady ? `Settings · PR Sift ${updateReady} is ready` : 'Settings'"
    @click="openSettings(updateReady ? 'about' : undefined)"
  >
    <Settings />
    <span v-if="updateReady" class="absolute top-0.5 right-0.5 size-2 rounded-full bg-attention ring-2 ring-toolbar" />
  </Button>
</template>
