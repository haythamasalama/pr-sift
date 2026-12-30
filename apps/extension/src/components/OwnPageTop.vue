<script setup lang="ts">
import { Settings } from '@lucide/vue'
import { installFonts } from '../lib/fonts'
import { WEBSITE_URL } from '../lib/links'
import BrandLogo from './BrandLogo.vue'

// The same bar as on the PR Sift website, with the pages of the extension in it. Settings are an icon, here as in the review.
export type OwnPageTab = 'welcome' | 'whats-new' | 'changelog' | 'settings'
defineProps<{ tab: OwnPageTab }>()

const TABS: readonly { id: OwnPageTab; label: string; href: string }[] = [
  { id: 'welcome', label: 'Welcome', href: './welcome.html' },
  { id: 'whats-new', label: 'What’s new', href: './whats-new.html#new' },
  { id: 'changelog', label: 'Changelog', href: './whats-new.html#changelog' },
]
installFonts()
</script>

<template>
  <header class="own-top">
    <nav class="own-bar" aria-label="Pages">
      <a :href="WEBSITE_URL" target="_blank" rel="noopener" class="own-bar-logo" aria-label="PR Sift website" title="PR Sift website"
        ><BrandLogo
      /></a>
      <a v-for="t in TABS" :key="t.id" :href="t.href" :aria-current="t.id === tab ? 'page' : undefined">{{ t.label }}</a>
      <a
        href="./options.html"
        class="own-bar-icon"
        aria-label="Settings"
        title="Settings"
        :aria-current="tab === 'settings' ? 'page' : undefined"
        ><Settings
      /></a>
    </nav>
  </header>
</template>
