<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { openPage } from '../../lib/extension'
import { FEEDBACK_URL, WEBSITE_URL } from '../../lib/links'
import { REVIEWS_URL } from '../../lib/updates'

/** On the settings page the bar at the top leads to what is new already. */
const { page = false } = defineProps<{ page?: boolean }>()

const LINKS = [
  { label: 'Website', href: WEBSITE_URL },
  { label: 'Send feedback', href: FEEDBACK_URL },
  { label: 'Rate PR Sift', href: REVIEWS_URL },
]
const LINK =
  'flex h-7 w-fit items-center gap-1 rounded-md px-2.5 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50'
</script>

<template>
  <div class="flex flex-wrap" data-settings-links>
    <button v-if="!page" type="button" :class="LINK" @click="openPage('whats-new')">What’s new</button>
    <button type="button" :class="LINK" @click="openPage('welcome')">Welcome</button>
    <a v-for="link in LINKS" :key="link.label" :class="LINK" :href="link.href" target="_blank" rel="noopener noreferrer"
      >{{ link.label }} <ArrowUpRight class="size-3"
    /></a>
  </div>
</template>
