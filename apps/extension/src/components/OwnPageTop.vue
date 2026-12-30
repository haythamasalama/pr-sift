<script setup lang="ts">
import { useWindowScroll } from '@vueuse/core'
import { Settings } from '@lucide/vue'
import { useNews } from '../features/news/useNews'
import { installFonts } from '../lib/fonts'
import { WEBSITE_URL } from '../lib/links'
import BrandLogo from './BrandLogo.vue'

// The same bar as on the PR Sift website, with the pages of the extension in it. Settings are an icon, here as in the review.
// The welcome is not in it: it opens once after the install, and About leads back to it.
export type OwnPageTab = 'whats-new' | 'changelog' | 'settings'
defineProps<{ tab?: OwnPageTab }>()

const TABS: readonly { id: OwnPageTab; label: string; href: string }[] = [
  { id: 'whats-new', label: 'What’s new', href: './whats-new.html#new' },
  { id: 'changelog', label: 'Changelog', href: './whats-new.html#changelog' },
]
const { news } = useNews()
const { y } = useWindowScroll()
installFonts()
</script>

<template>
  <header class="own-top" :data-moved="y > 0">
    <nav class="own-bar" aria-label="Pages">
      <a :href="WEBSITE_URL" target="_blank" rel="noopener" class="own-bar-logo" title="PR Sift website"><BrandLogo />PR Sift</a>
      <a v-for="t in TABS" :key="t.id" :href="t.href" :aria-current="t.id === tab ? 'page' : undefined"
        >{{ t.label }}<span v-if="t.id === 'whats-new' && news.length" class="own-bar-new">New</span></a
      >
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
