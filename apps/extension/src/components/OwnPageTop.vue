<script setup lang="ts">
import { Moon, Settings, Sun } from '@lucide/vue'
import { useAppearance } from '../features/appearance/useAppearance'
import { openOptions } from '../lib/extension'
import { PULLS_PAGE, WEBSITE_URL } from '../lib/links'
import BrandLogo from './BrandLogo.vue'
import GithubMark from './GithubMark.vue'

// The same bar as on the PR Sift website, with the pages of the extension in it.
export type OwnPageTab = 'welcome' | 'whats-new' | 'changelog'
defineProps<{ tab: OwnPageTab }>()

const TABS: readonly { id: OwnPageTab; label: string; href: string }[] = [
  { id: 'welcome', label: 'Welcome', href: './welcome.html' },
  { id: 'whats-new', label: 'What’s new', href: './whats-new.html#new' },
  { id: 'changelog', label: 'Changelog', href: './whats-new.html#changelog' },
]
const { dark, setTheme } = useAppearance()
</script>

<template>
  <header class="own-top">
    <nav class="own-bar" aria-label="Pages">
      <a :href="WEBSITE_URL" target="_blank" rel="noopener" class="own-bar-logo" aria-label="PR Sift website" title="PR Sift website"
        ><BrandLogo
      /></a>
      <a v-for="t in TABS" :key="t.id" :href="t.href" :aria-current="t.id === tab ? 'page' : undefined">{{ t.label }}</a>
      <span class="own-bar-end">
        <button
          type="button"
          aria-label="Switch between light and dark"
          title="Switch between light and dark"
          @click="setTheme(dark ? 'light' : 'dark')"
        >
          <component :is="dark ? Sun : Moon" />
        </button>
        <button type="button" data-page="settings" aria-label="Settings" title="Settings" @click="openOptions()"><Settings /></button>
        <a :href="PULLS_PAGE"><GithubMark /> Open GitHub</a>
      </span>
    </nav>
  </header>
</template>
