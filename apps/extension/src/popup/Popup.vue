<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { Settings } from '@lucide/vue'
import BrandLogo from '../components/BrandLogo.vue'
import { openOptions, openPage } from '../lib/extension'
import { PULLS_URL, WEBSITE_URL } from '../lib/links'
import { getSettings, saveSetting } from '../lib/settings'
import { useNews } from '../features/news/useNews'
import { useUpdates } from '../features/updates/useUpdates'
import { openInTab, pageKind } from './pageAction'

const { ready: updateReady, restart } = useUpdates()
const { news } = useNews()

const tab = shallowRef<chrome.tabs.Tab | null>(null)
const page = computed(() => pageKind(tab.value?.url))
const main = computed(() =>
  page.value === 'pr' ? 'Review this pull request' : page.value === 'list' ? 'Open this list in PR Sift' : 'Your pull requests',
)
const autoOpen = shallowRef(false)

onMounted(async () => {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true })
  tab.value = active ?? null
  autoOpen.value = (await getSettings()).autoOpen
})

async function go(url: string) {
  await chrome.tabs.create({ url })
  window.close()
}

async function openHere() {
  if (tab.value) await openInTab(tab.value)
  window.close()
}

function openSettings() {
  openOptions()
  window.close()
}

function readNews() {
  openPage('whats-new')
  window.close()
}

function toggleAuto() {
  autoOpen.value = !autoOpen.value
  void saveSetting('autoOpen', autoOpen.value)
}
</script>

<template>
  <main class="menu">
    <header>
      <button type="button" class="menu-brand" title="PR Sift website" @click="go(WEBSITE_URL)"><BrandLogo /> PR Sift</button>
      <button type="button" class="menu-icon" aria-label="Settings" title="Settings" @click="openSettings"><Settings /></button>
    </header>

    <button type="button" class="menu-main" @click="page ? openHere() : go(PULLS_URL)">{{ main }}</button>
    <button type="button" class="menu-row" role="switch" :aria-checked="autoOpen" @click="toggleAuto">
      Open automatically <span class="menu-switch" />
    </button>

    <!-- Only while there is something to say. -->
    <button v-if="updateReady" type="button" class="menu-row" @click="restart">Version {{ updateReady }} is ready <b>Restart</b></button>
    <button v-else-if="news.length" type="button" class="menu-row" @click="readNews">What’s new <i>New</i></button>
  </main>
</template>
