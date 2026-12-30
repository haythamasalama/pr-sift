<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useElementSize } from '@vueuse/core'
import ThemeTiles from '../appearance/ThemeTiles.vue'
import { useAppearance } from '../appearance/useAppearance'
// The review's own markup, taken by tools/capture/look-sample.mjs. The live styles color it, so a press changes it at once.
import sample from './lookSample.html?raw'

/** The width it was taken at. */
const SAMPLE_WIDTH = 1000

const { dark, themeStyle, rootAttrs } = useAppearance()

const view = useTemplateRef<HTMLElement>('view')
const { width, height } = useElementSize(view)
const zoom = computed(() => (width.value || SAMPLE_WIDTH) / SAMPLE_WIDTH)
</script>

<!-- eslint-disable vue/no-v-html -- the sample is a file of this repository, never anyone's text -->
<template>
  <div class="look" data-field="sand">
    <ThemeTiles />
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
