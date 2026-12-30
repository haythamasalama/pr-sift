<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue'
import { useElementSize } from '@vueuse/core'
import { Check } from '@lucide/vue'
import type { ThemeStyle } from '../../lib/types'
import { codeFor, THEME_STYLES, useAppearance } from '../appearance/useAppearance'
import LookTile from './LookTile.vue'
// The review's own markup, taken by tools/capture/look-sample.mjs. The live styles color it, so a press changes it at once.
import sample from './lookSample.html?raw'

/** The width it was taken at. */
const SAMPLE_WIDTH = 1000

const { dark, themeStyle, codeTheme, rootAttrs, setThemeStyle } = useAppearance()
const code = computed(() => codeFor(codeTheme.value, dark.value))

const view = useTemplateRef<HTMLElement>('view')
const { width, height } = useElementSize(view)
const zoom = computed(() => (width.value || SAMPLE_WIDTH) / SAMPLE_WIDTH)

const tiles = useTemplateRef<HTMLElement>('tiles')
async function move(by: number) {
  const at = THEME_STYLES.findIndex((t) => t.value === themeStyle.value)
  void setThemeStyle(THEME_STYLES[(at + by + THEME_STYLES.length) % THEME_STYLES.length]!.value)
  await nextTick()
  tiles.value?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
}
const pick = (value: ThemeStyle) => void setThemeStyle(value)
</script>

<!-- eslint-disable vue/no-v-html -- the sample is a file of this repository, never anyone's text -->
<template>
  <div class="look" data-field="sand">
    <div
      ref="tiles"
      class="look-tiles"
      role="radiogroup"
      aria-label="Theme"
      @keydown.left.stop.prevent="move(-1)"
      @keydown.right.stop.prevent="move(1)"
    >
      <button
        v-for="t in THEME_STYLES"
        :key="t.value"
        type="button"
        role="radio"
        class="look-tile"
        :aria-checked="themeStyle === t.value"
        :tabindex="themeStyle === t.value ? 0 : -1"
        :data-theme-style="t.value"
        @click="pick(t.value)"
      >
        <LookTile :value="t.value" :code="code" :dark="dark" />
        <span class="look-name"><Check v-if="themeStyle === t.value" />{{ t.label }}</span>
      </button>
    </div>
    <div class="look-window" role="img" :aria-label="`A review in the ${themeStyle} theme`">
      <div class="look-bar" aria-hidden="true"><i /><i /><i /><span>github.com/acme/storefront/pull/482/files</span></div>
      <div ref="view" class="look-view" aria-hidden="true" inert>
        <div
          class="ps-root look-sample"
          :class="{ dark }"
          v-bind="rootAttrs"
          :style="{ width: `${SAMPLE_WIDTH}px`, height: `${height / zoom}px`, transform: `scale(${zoom})` }"
          v-html="sample"
        />
      </div>
    </div>
  </div>
</template>
