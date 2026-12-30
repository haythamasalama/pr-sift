<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import OwnPageTop from '../../components/OwnPageTop.vue'
import { openOptions } from '../../lib/extension'
import { installFonts } from '../../lib/fonts'
import { useAppearance } from '../appearance/useAppearance'
import Changelog from './Changelog.vue'
import { useNews } from './useNews'
import WhatsNew from './WhatsNew.vue'

installFonts()
const { dark } = useAppearance()

const readHash = () => (location.hash === '#changelog' ? 'changelog' : 'whats-new')
const tab = shallowRef<'whats-new' | 'changelog'>(readHash())
function onHash() {
  tab.value = readHash()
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
    <OwnPageTop :tab="tab">
      <button type="button" class="own-button own-button-quiet own-button-small" @click="openOptions()">Settings</button>
    </OwnPageTop>
    <Changelog v-if="tab === 'changelog'" :dark="dark" />
    <WhatsNew v-else :dark="dark" />
  </div>
</template>
