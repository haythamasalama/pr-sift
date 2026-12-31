<script setup lang="ts">
import { Settings } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import McpButton from '../assistant/McpButton.vue'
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
  <!-- Only what is opened often stays here. What's new waits in Settings, and comes up by itself when there is something. -->
  <NewsButton :narrow="narrow" :named="side" :only-new="!side" :side="side ? 'top' : 'bottom'" />
  <span v-if="side" class="flex-1" />
  <McpButton :reviewing="reviewing" />
  <AppearanceMenu :places="!narrow" :side="side ? 'top' : 'bottom'" />
  <Button
    variant="ghost"
    size="icon"
    class="relative size-8 text-muted-foreground"
    :aria-label="updateReady ? 'Settings, update ready' : 'Settings'"
    :title="updateReady ? `Settings · PR Sift ${updateReady} is ready` : 'Settings'"
    @click="openSettings(updateReady ? 'updates' : undefined)"
  >
    <Settings />
    <span v-if="updateReady" class="absolute top-0.5 right-0.5 size-2 rounded-full bg-attention ring-2 ring-toolbar" />
  </Button>
</template>
