<script setup lang="ts">
import { PanelLeft, PanelTop, Settings } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import GithubMark from '../../components/GithubMark.vue'
import { useAppearance } from '../appearance/useAppearance'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import { useUpdates } from '../updates/useUpdates'
import CodeColorsMenu from './CodeColorsMenu.vue'
import { plainClick } from './clicks'

defineProps<{
  /** GitHub's page of what is on screen. */
  href: string
  /** No room for the word beside the icon, or for the tabs on the side. */
  narrow: boolean
}>()
const emit = defineEmits<{ github: [] }>()

const { tabPlace, setTabPlace } = useAppearance()
const { ready: updateReady } = useUpdates()
const openSettings = useSettingsOpener()
</script>

<template>
  <div class="flex shrink-0 items-center gap-0.5">
    <Button
      as-child
      variant="ghost"
      class="h-[30px] gap-[7px] px-2.5 text-[13px] text-foreground no-underline"
      title="Open this page on GitHub"
      :aria-label="narrow ? 'Open this page on GitHub' : undefined"
    >
      <a :href="href" @click="plainClick($event, () => emit('github'))"
        ><GithubMark class="size-[15px]" /><span v-if="!narrow">GitHub</span></a
      >
    </Button>
    <CodeColorsMenu />
    <Button
      v-if="!narrow"
      variant="ghost"
      size="icon"
      class="size-[30px] text-muted-foreground"
      :aria-label="tabPlace === 'side' ? 'Tabs on top' : 'Tabs on the side'"
      :title="tabPlace === 'side' ? 'Tabs on top' : 'Tabs on the side'"
      @click="setTabPlace(tabPlace === 'side' ? 'top' : 'side')"
    >
      <PanelTop v-if="tabPlace === 'side'" /><PanelLeft v-else />
    </Button>
    <Button
      variant="ghost"
      size="icon"
      class="relative size-[30px] text-muted-foreground"
      :aria-label="updateReady ? 'Settings, update ready' : 'Settings'"
      :title="updateReady ? `Settings · PR Sift ${updateReady} is ready` : 'Settings'"
      @click="openSettings(updateReady ? 'about' : undefined)"
    >
      <Settings />
      <span v-if="updateReady" class="absolute top-0.5 right-0.5 size-2 rounded-full bg-attention ring-2 ring-frame" />
    </Button>
  </div>
</template>
