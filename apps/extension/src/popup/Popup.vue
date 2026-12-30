<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import BrandLogo from '../components/BrandLogo.vue'
import { openOptions, openPage, type OwnPage } from '../lib/extension'
import { PULLS_URL, SAMPLE_PR_URL, WEBSITE_URL } from '../lib/links'
import { getSettings, saveSetting } from '../lib/settings'
import { useNews } from '../features/news/useNews'
import { useStart } from '../features/start/useStart'
import { useUpdates } from '../features/updates/useUpdates'
import { openInTab, pageKind } from './pageAction'

const { version, ready: updateReady, restart } = useUpdates()
const { news } = useNews()
const { untouched } = useStart()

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

function show(page: OwnPage) {
  openPage(page)
  window.close()
}

function toggleAuto() {
  autoOpen.value = !autoOpen.value
  void saveSetting('autoOpen', autoOpen.value)
}
</script>

<template>
  <main class="menu">
    <header class="menu-head">
      <button type="button" class="menu-brand" title="PR Sift website" @click="go(WEBSITE_URL)"><BrandLogo /> PR Sift</button>
      <small>{{ version }}</small>
    </header>

    <button type="button" class="menu-main" @click="page ? openHere() : go(PULLS_URL)">{{ main }}</button>
    <button v-if="page === 'pr'" type="button" class="menu-second" @click="go(PULLS_URL)">Your pull requests</button>
    <button v-else-if="untouched && !page" type="button" class="menu-second" @click="go(SAMPLE_PR_URL)">Try a sample pull request</button>

    <button type="button" class="menu-row" role="switch" :aria-checked="autoOpen" @click="toggleAuto">
      Open automatically <span class="menu-switch" />
    </button>
    <button v-if="updateReady" type="button" class="menu-row" @click="restart">Version {{ updateReady }} is ready <b>Restart</b></button>

    <nav>
      <button type="button" @click="show('welcome')">Welcome</button>
      <button type="button" @click="show('whats-new')">What’s new <i v-if="news.length">New</i></button>
      <button type="button" @click="openSettings">Settings</button>
    </nav>
  </main>
</template>
