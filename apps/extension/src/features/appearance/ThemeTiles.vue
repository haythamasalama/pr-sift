<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue'
import { Check } from '@lucide/vue'
import LookTile from './LookTile.vue'
import { codeFor, THEME_STYLES, useAppearance } from './useAppearance'

const { dark, themeStyle, codeTheme, setThemeStyle } = useAppearance()
const code = computed(() => codeFor(codeTheme.value, dark.value))

const tiles = useTemplateRef<HTMLElement>('tiles')
async function move(by: number) {
  const at = THEME_STYLES.findIndex((t) => t.value === themeStyle.value)
  void setThemeStyle(THEME_STYLES[(at + by + THEME_STYLES.length) % THEME_STYLES.length]!.value)
  await nextTick()
  tiles.value?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
}
</script>

<template>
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
      @click="setThemeStyle(t.value)"
    >
      <LookTile :value="t.value" :code="code" :dark="dark" />
      <span class="look-name"><Check v-if="themeStyle === t.value" />{{ t.label }}</span>
    </button>
  </div>
</template>
