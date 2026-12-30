<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { FlaskConical, GraduationCap, Globe, List, PanelTopOpen, RefreshCw, Settings, Sparkles } from '@lucide/vue'
import BrandLogo from '../components/BrandLogo.vue'
import PullRequestMark from '../components/PullRequestMark.vue'
import { openOptions, openPage, type OwnPage } from '../lib/extension'
import { PULLS_URL, SAMPLE_PR_URL, WEBSITE_URL } from '../lib/links'
import { getSettings, saveSetting } from '../lib/settings'
import type { NewsItem } from '../features/news/news'
import { useNews } from '../features/news/useNews'
import { useStart } from '../features/start/useStart'
import { useUpdates } from '../features/updates/useUpdates'
import { openInTab, pageKind } from './pageAction'

const { version, ready: updateReady, restart } = useUpdates()
const { news, markSeen } = useNews()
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

function openSettings(section?: string) {
  openOptions(section)
  window.close()
}

function show(page: OwnPage) {
  openPage(page)
  window.close()
}

async function openNews(item: NewsItem) {
  await markSeen([item.id])
  if ('href' in item.action) await go(item.action.href)
  else openSettings(item.action.settings)
}

function toggleAuto() {
  autoOpen.value = !autoOpen.value
  void saveSetting('autoOpen', autoOpen.value)
}
</script>

<template>
  <main class="menu">
    <header class="menu-head">
      <BrandLogo class="menu-logo" />
      <h1>PR Sift</h1>
    </header>

    <button type="button" class="menu-main" @click="page ? openHere() : go(PULLS_URL)"><PullRequestMark /> {{ main }}</button>

    <button v-if="updateReady" type="button" class="menu-row" @click="restart">
      <RefreshCw /> <span>Version {{ updateReady }} is ready</span> <b>Restart</b>
    </button>
    <button v-for="item in news" :key="item.id" type="button" class="menu-row" @click="openNews(item)">
      <i class="menu-dot" /> <span>New: {{ item.name }}</span>
    </button>
    <template v-if="untouched">
      <button type="button" class="menu-row" @click="go(SAMPLE_PR_URL)"><FlaskConical /> <span>Try a sample pull request</span></button>
      <button type="button" class="menu-row" @click="show('welcome')"><GraduationCap /> <span>How PR Sift works</span></button>
    </template>
    <button v-if="page" type="button" class="menu-row" @click="go(PULLS_URL)"><List /> <span>Your pull requests</span></button>
    <button type="button" class="menu-row" role="switch" :aria-checked="autoOpen" @click="toggleAuto">
      <PanelTopOpen /> <span>Open automatically</span> <span class="menu-switch" />
    </button>

    <nav class="menu-more">
      <button type="button" class="menu-row" @click="show('whats-new')">
        <Sparkles /> <span>What’s new</span> <small>{{ version }}</small>
      </button>
      <button type="button" class="menu-row" @click="openSettings()"><Settings /> <span>Settings</span></button>
      <button type="button" class="menu-row" @click="go(WEBSITE_URL)"><Globe /> <span>Website</span></button>
    </nav>
  </main>
</template>
