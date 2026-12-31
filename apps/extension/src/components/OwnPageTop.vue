<script setup lang="ts">
import { Settings } from '@lucide/vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useNews } from '../features/news/useNews'
import { installFonts } from '../lib/fonts'
import { WEBSITE_URL } from '../lib/links'
import BrandLogo from './BrandLogo.vue'

// The same menu as on the PR Sift website, with the pages of the extension in it. Settings are an icon, here as in the review.
// The welcome is not in it: it opens once after the install, and the settings lead back to it.
export type OwnPageTab = 'whats-new' | 'changelog' | 'settings'
const { tab } = defineProps<{ tab?: OwnPageTab }>()

const TABS: readonly { id: OwnPageTab; label: string; href: string }[] = [
  { id: 'whats-new', label: 'What’s new', href: './whats-new.html#new' },
  { id: 'changelog', label: 'Changelog', href: './whats-new.html#changelog' },
]
const { news } = useNews()
installFonts()

// One quiet mark for the whole menu: it comes under the link you point at, and slides with you to the next one.
const mark = ref({ x: 0, width: 0, on: false, still: true })
function moveMark(link?: HTMLElement | null) {
  // From nowhere it appears in place. Only between two links does it slide.
  const still = !mark.value.on
  mark.value = link ? { x: link.offsetLeft, width: link.offsetWidth, on: true, still } : { ...mark.value, on: false }
}
const onPoint = (event: PointerEvent) => {
  const link = (event.target as HTMLElement).closest<HTMLElement>('a')
  if (link && event.pointerType === 'mouse') moveMark(link)
}

// The glass under the words comes only once the page has moved.
const afloat = ref(false)
const onScroll = () => (afloat.value = window.scrollY > 12)
onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="own-top">
    <nav class="own-bar" :class="{ 'is-afloat': afloat }" aria-label="Pages">
      <a :href="WEBSITE_URL" target="_blank" rel="noopener" class="own-bar-logo" aria-label="PR Sift website"
        ><BrandLogo /><b>PR Sift</b></a
      >
      <span class="own-bar-links" @pointerover="onPoint" @pointerleave="moveMark()">
        <i
          class="own-bar-mark"
          :class="{ 'is-on': mark.on, 'is-still': mark.still }"
          :style="{ width: `${mark.width}px`, translate: `${mark.x}px` }"
        />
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
      </span>
    </nav>
  </header>
</template>
