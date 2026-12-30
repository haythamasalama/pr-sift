<script setup lang="ts">
import BrandLogo from './BrandLogo.vue'

export type OwnPageTab = 'welcome' | 'whats-new' | 'changelog'
defineProps<{ tab: OwnPageTab }>()

const TABS: readonly { id: OwnPageTab; label: string; href: string }[] = [
  { id: 'welcome', label: 'Welcome', href: './welcome.html' },
  { id: 'whats-new', label: 'What’s new', href: './whats-new.html#new' },
  { id: 'changelog', label: 'Changelog', href: './whats-new.html#changelog' },
]
</script>

<template>
  <header class="own-top">
    <span class="own-brand"><BrandLogo /> PR Sift</span>
    <nav class="own-tabs" aria-label="Pages">
      <a v-for="t in TABS" :key="t.id" :href="t.href" :aria-current="t.id === tab ? 'page' : undefined">{{ t.label }}</a>
    </nav>
    <span class="own-top-end"><slot /></span>
  </header>
</template>
