<script setup lang="ts">
import { Settings } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import GithubMark from '../../components/GithubMark.vue'
import { useSettingsOpener } from '../settings/useSettingsOpener'
import { useUpdates } from '../updates/useUpdates'
import AppearanceMenu from './AppearanceMenu.vue'
import TabsPlaceMenu from './TabsPlaceMenu.vue'
import { plainClick } from './clicks'

const {
  href,
  narrow,
  side = false,
} = defineProps<{
  /** GitHub's page of what is on screen. */
  href: string
  /** No room for the word beside the icon, or for the tabs on the side. */
  narrow: boolean
  /** Under the tabs on the side, one below the other. */
  side?: boolean
}>()
const emit = defineEmits<{ github: [] }>()

const { ready: updateReady } = useUpdates()
const openSettings = useSettingsOpener()
</script>

<template>
  <div class="flex shrink-0 items-center gap-0.5" :class="side ? 'flex-col' : ''">
    <Button
      as-child
      variant="ghost"
      class="h-[30px] gap-[7px] text-[13px] font-normal text-muted-foreground no-underline hover:text-foreground"
      :class="narrow || side ? 'w-[30px] px-0' : 'px-2'"
      title="Open this page on GitHub"
      :aria-label="narrow || side ? 'Open this page on GitHub' : undefined"
    >
      <a :href="href" @click="plainClick($event, () => emit('github'))"
        ><GithubMark class="size-4" /><span v-if="!narrow && !side">GitHub</span></a
      >
    </Button>
    <AppearanceMenu :side="side ? 'right' : 'bottom'" />
    <TabsPlaceMenu v-if="!narrow" />
    <Button
      variant="ghost"
      size="icon"
      class="relative size-[30px] text-muted-foreground"
      :aria-label="updateReady ? 'Settings, update ready' : 'Settings'"
      :title="updateReady ? `Settings · PR Sift ${updateReady} is ready` : 'Settings'"
      @click="openSettings(updateReady ? 'about' : undefined)"
    >
      <Settings />
      <span v-if="updateReady" class="absolute top-0.5 right-0.5 size-2 rounded-full bg-attention ring-2 ring-toolbar" />
    </Button>
  </div>
</template>
