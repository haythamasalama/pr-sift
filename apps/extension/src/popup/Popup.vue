<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { FlaskConical, GitPullRequest, GraduationCap, Globe, List, Settings, Sparkles } from '@lucide/vue'
import BrandLogo from '../components/BrandLogo.vue'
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
      <span class="menu-version">{{ version }}</span>
    </header>

    <button v-if="page" type="button" class="menu-main" @click="openHere">
      <GitPullRequest v-if="page === 'pr'" /><List v-else />
      {{ page === 'pr' ? 'Review this pull request' : 'Open this list in PR Sift' }}
    </button>

    <section class="menu-card">
      <p v-if="!page" class="menu-note">Works on pull requests inside GitHub</p>
      <button type="button" class="menu-row" @click="go(PULLS_URL)"><List /> Your pull requests</button>
      <button v-if="untouched" type="button" class="menu-row" @click="go(SAMPLE_PR_URL)"><FlaskConical /> Try a sample pull request</button>
      <button v-if="untouched" type="button" class="menu-row" @click="show('welcome')"><GraduationCap /> How PR Sift works</button>
      <button type="button" class="menu-row" role="switch" :aria-checked="autoOpen" @click="toggleAuto">
        <GitPullRequest /> Open automatically <span class="menu-switch" />
      </button>
    </section>

    <section v-if="updateReady || news.length" class="menu-card">
      <button v-if="updateReady" type="button" class="menu-row" @click="restart">
        <i class="menu-dot" /> Version {{ updateReady }} is ready <b>Restart</b>
      </button>
      <button v-for="item in news" :key="item.id" type="button" class="menu-row" @click="openNews(item)">
        <i class="menu-dot" /> New: {{ item.name }}
      </button>
    </section>

    <nav class="menu-tiles">
      <button type="button" @click="go(WEBSITE_URL)"><Globe /> Website</button>
      <button type="button" @click="show('whats-new')"><Sparkles /> What’s new</button>
      <button type="button" class="menu-gear" @click="openSettings()"><Settings /> Settings</button>
    </nav>
  </main>
</template>
