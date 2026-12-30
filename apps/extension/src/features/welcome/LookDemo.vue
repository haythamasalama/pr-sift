<script setup lang="ts">
import { Check, Monitor, Moon, Sun } from '@lucide/vue'
import AppearancePreview from '../settings/AppearancePreview.vue'
import { CODE_THEMES, THEME_STYLES, useAppearance } from '../appearance/useAppearance'
import type { ThemeMode } from '../../lib/types'

const { dark, theme, themeStyle, codeTheme, rootAttrs, setTheme, setThemeStyle, setCodeTheme } = useAppearance()

const MODES: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: 'Auto', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]
</script>

<template>
  <div class="demo-card look">
    <div class="ps-root look-preview" :class="{ dark }" v-bind="rootAttrs"><AppearancePreview bare /></div>
    <fieldset>
      <legend>Theme</legend>
      <button
        v-for="t in THEME_STYLES"
        :key="t.value"
        type="button"
        :aria-pressed="themeStyle === t.value"
        :data-theme-style="t.value"
        @click="setThemeStyle(t.value)"
      >
        <Check v-if="themeStyle === t.value" />{{ t.label }}
      </button>
    </fieldset>
    <fieldset>
      <legend>Code colors</legend>
      <button
        v-for="t in CODE_THEMES"
        :key="t.value"
        type="button"
        :aria-pressed="codeTheme === t.value"
        :data-code-theme="t.value"
        @click="setCodeTheme(t.value)"
      >
        <Check v-if="codeTheme === t.value" />{{ t.label }}
      </button>
    </fieldset>
    <fieldset>
      <legend>Mode</legend>
      <button v-for="m in MODES" :key="m.value" type="button" :aria-pressed="theme === m.value" @click="setTheme(m.value)">
        <component :is="m.icon" />{{ m.label }}
      </button>
    </fieldset>
  </div>
</template>
