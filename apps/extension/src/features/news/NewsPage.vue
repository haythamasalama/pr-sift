<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import OwnPageTop from '../../components/OwnPageTop.vue'
import { installFonts } from '../../lib/fonts'
import { useAppearance } from '../appearance/useAppearance'
import Changelog from './Changelog.vue'
import PastStory from './PastStory.vue'
import { STORIES } from './stories'
import { useNews } from './useNews'
import WhatsNew from './WhatsNew.vue'

installFonts()
const { dark } = useAppearance()

// #changelog, or the number of an earlier version. Anything else is what is new.
const readHash = () => location.hash.slice(1)
const at = shallowRef(readHash())
const past = computed(() => STORIES.find((story) => story.version === at.value))
function onHash() {
  at.value = readHash()
  window.scrollTo(0, 0)
}
onMounted(() => window.addEventListener('hashchange', onHash))
onBeforeUnmount(() => window.removeEventListener('hashchange', onHash))

// This page is where it is read, so the marks on the buttons go.
const { news, markSeen } = useNews()
watch(news, (items) => items.length && void markSeen(), { immediate: true })
</script>

<template>
  <div class="ps-root own-page" :class="{ dark }" data-style="prsift">
    <OwnPageTop :tab="at === 'changelog' ? 'changelog' : 'whats-new'" />
    <Changelog v-if="at === 'changelog'" :dark="dark" />
    <PastStory v-else-if="past" :key="past.version" :story="past" :dark="dark" />
    <WhatsNew v-else :dark="dark" />
  </div>
</template>
