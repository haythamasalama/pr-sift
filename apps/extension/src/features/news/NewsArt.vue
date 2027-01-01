<script setup lang="ts">
import { Code, GitPullRequest } from '@lucide/vue'
import BrandLogo from '../../components/BrandLogo.vue'
import ThemeSwatch from '../appearance/ThemeSwatch.vue'
import { THEME_STYLES, useAppearance } from '../appearance/useAppearance'
import { AI_LOGOS } from '../welcome/aiLogos'

// Beside the button it follows GitHub's page, which can be light while PR Sift is dark.
const { dark = undefined } = defineProps<{ id: string; dark?: boolean }>()
const { dark: own } = useAppearance()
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
  <div v-else-if="id === 'tabs'" class="news-art" data-art="tabs" aria-hidden="true">
    <span class="news-tab"><Code />Code</span>
    <span class="news-tab" data-on="true"><GitPullRequest />Pull requests</span>
    <span class="news-tab"><b />#482</span>
  </div>
  <div v-else-if="id === 'split'" class="news-art" data-art="split" aria-hidden="true">
    <span
      v-for="half in [
        [62, 40, 54, 30],
        [48, 62, 34, 52],
      ]"
      :key="half[0]"
      class="news-half"
      ><b /><i v-for="width in half" :key="width" :style="{ width: `${width}px` }"
    /></span>
  </div>
  <div v-else-if="id === 'looks'" class="news-art" data-art="looks" aria-hidden="true">
    <ThemeSwatch v-for="t in THEME_STYLES" :key="t.value" :name="t.value" :dark="dark ?? own" />
  </div>
</template>
