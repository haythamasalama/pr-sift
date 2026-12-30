<script setup lang="ts">
import { watch } from 'vue'
import { parseChangelog } from '@pr-sift/core'
import changelog from '../../../../../CHANGELOG.md?raw'
import BrandLogo from '../../components/BrandLogo.vue'
import { openOptions, openPage } from '../../lib/extension'
import { installFonts } from '../../lib/fonts'
import { currentVersion } from '../../lib/updates'
import { useAppearance } from '../appearance/useAppearance'
import { NEWS } from './news'
import NewsArt from './NewsArt.vue'
import { useNews } from './useNews'

const KINDS: Record<string, string> = { Added: 'New', Changed: 'Better', Fixed: 'Fixed' }
const day = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const version = currentVersion()
const releases = parseChangelog(changelog).map((release) => ({
  ...release,
  id: `v${release.version}`,
  name: release.date ? release.version : 'Next version',
  day: release.date ? day.format(new Date(release.date)) : 'Not released yet',
  features: NEWS.filter((item) => item.since === release.version),
}))

installFonts()
const { dark } = useAppearance()

// This page is where it is read, so the marks on the buttons go.
const { news, markSeen } = useNews()
watch(news, (items) => items.length && void markSeen(), { immediate: true })
</script>

<template>
  <div class="ps-root own-page changelog" :class="{ dark }" data-style="prsift">
    <header class="changelog-top">
      <span class="own-brand"><BrandLogo /> PR Sift</span>
      <span class="changelog-links">
        <button type="button" class="own-button own-button-quiet own-button-small" @click="openPage('welcome')">How it works</button>
        <button type="button" class="own-button own-button-quiet own-button-small" @click="openOptions()">Settings</button>
      </span>
    </header>
    <div class="changelog-body">
      <nav aria-label="Versions">
        <a v-for="release in releases" :key="release.id" :href="`#${release.id}`"
          >{{ release.name }} <span>{{ release.day }}</span></a
        >
      </nav>
      <main>
        <h1>What’s new</h1>
        <section v-for="release in releases" :id="release.id" :key="release.id" class="changelog-release">
          <header>
            <h2>{{ release.name }}</h2>
            <p>{{ release.day }}</p>
            <b v-if="release.version === version">You have this version</b>
          </header>
          <article v-for="item in release.features" :key="item.id" class="changelog-feature">
            <NewsArt :id="item.id" />
            <div>
              <h3>{{ item.name }}</h3>
              <p>{{ item.text }}</p>
              <a v-if="'href' in item.action" :href="item.action.href" class="own-button own-button-small">{{ item.action.label }}</a>
              <button v-else type="button" class="own-button own-button-small" @click="openOptions(item.action.settings)">
                {{ item.action.label }}
              </button>
            </div>
          </article>
          <template v-for="group in release.groups" :key="group.kind">
            <h3 class="changelog-kind">{{ KINDS[group.kind] ?? group.kind }}</h3>
            <ul>
              <li v-for="item in group.items" :key="item.title">
                <h4>{{ item.title }}</h4>
                <p v-if="item.text">{{ item.text }}</p>
              </li>
            </ul>
          </template>
        </section>
      </main>
    </div>
  </div>
</template>
