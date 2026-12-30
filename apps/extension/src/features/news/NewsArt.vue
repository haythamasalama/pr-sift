<script setup lang="ts">
import BrandLogo from '../../components/BrandLogo.vue'
import { AI_LOGOS } from '../welcome/aiLogos'

defineProps<{ id: string }>()
const AIS = ['Claude Code', 'Codex', 'Cursor'].map((name) => AI_LOGOS.find((ai) => ai.name === name)!)
</script>

<template>
  <div v-if="id === 'ai'" class="news-art" data-art="ai" aria-hidden="true">
    <span v-for="ai in AIS" :key="ai.name" class="news-tile"
      ><svg viewBox="0 0 24 24" fill="currentColor"><path :d="ai.path" /></svg
    ></span>
    <i />
    <BrandLogo class="news-logo" />
  </div>
  <div v-else-if="id === 'pulls'" class="news-art" data-art="pulls" aria-hidden="true">
    <span v-for="width in [150, 186, 122]" :key="width" class="news-line"><b /><i :style="{ width: `${width}px` }" /></span>
  </div>
</template>
