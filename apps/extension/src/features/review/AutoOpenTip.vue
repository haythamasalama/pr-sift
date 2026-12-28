<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { CheckCircle2, X, Zap } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import NewDot from '../../components/NewDot.vue'
import NoticeBar from '../../components/NoticeBar.vue'
import { storageGet, storageSet } from '../../lib/extension'
import { saveSetting } from '../../lib/settings'
import { useSettingsOpener } from '../settings/useSettingsOpener'

const { enabled, setting = 'autoOpen' } = defineProps<{ enabled: boolean; setting?: 'autoOpen' | 'autoOpenList' }>()

const WORDS = {
  autoOpen: {
    ask: 'Open PR Sift automatically?',
    text: 'Pull requests will open straight in PR Sift, with no button to click.',
    done: 'PR Sift now opens automatically.',
  },
  autoOpenList: {
    ask: 'Open the list automatically?',
    text: 'Pull request lists will open straight in PR Sift, with no button to click.',
    done: 'The list now opens automatically.',
  },
}
const words = WORDS[setting]
const TIP_KEY = `${setting}TipDismissed`
const dismissed = shallowRef(true)
const turnedOn = shallowRef(false)
const openSettings = useSettingsOpener()

onMounted(async () => {
  dismissed.value = Boolean(await storageGet<boolean>(TIP_KEY))
})

async function dismiss() {
  dismissed.value = true
  turnedOn.value = false
  await storageSet({ [TIP_KEY]: true })
}

async function turnOn() {
  turnedOn.value = true
  await Promise.all([saveSetting(setting, true), storageSet({ [TIP_KEY]: true })])
}
</script>

<template>
  <NoticeBar v-if="turnedOn" :title="words.done">
    <template #icon><CheckCircle2 class="text-success" /></template>
    Turn it off any time in Settings.
    <template #actions>
      <Button variant="outline" size="sm" @click="openSettings('review')">Settings</Button>
      <Button variant="ghost" size="icon-sm" aria-label="Dismiss" title="Dismiss" @click="dismiss"><X /></Button>
    </template>
  </NoticeBar>
  <NoticeBar v-else-if="!enabled && !dismissed" :title="words.ask">
    <template #icon><Zap class="fill-attention/25 text-attention" /></template>
    {{ words.text }}
    <template #actions>
      <Button variant="outline" size="sm" class="relative" @click="turnOn">
        Turn on
        <NewDot class="absolute -top-1 -right-1" />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Dismiss" title="Not now" @click="dismiss"><X /></Button>
    </template>
  </NoticeBar>
</template>
