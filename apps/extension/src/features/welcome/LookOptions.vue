<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'
import type { ThemeMode } from '../../lib/types'
import { CODE_THEMES, codeFor, themeAttrs, useAppearance } from '../appearance/useAppearance'

const { dark, theme, codeTheme, setTheme, setCodeTheme } = useAppearance()

const MODES: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: 'Like my computer', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]
</script>

<template>
  <p id="code-colors">Code colors</p>
  <div class="welcome-chips" role="group" aria-labelledby="code-colors">
    <button
      v-for="t in CODE_THEMES"
      :key="t.value"
      type="button"
      :aria-pressed="codeTheme === t.value"
      :data-code-theme="t.value"
      @click="setCodeTheme(t.value)"
    >
      <span class="ps-root look-dots" :class="{ dark }" v-bind="themeAttrs('github', codeFor(t.value, dark))" aria-hidden="true"
        ><i /><i /><i /></span
      >{{ t.label }}
    </button>
  </div>
  <p id="light-or-dark">Light or dark</p>
  <div class="welcome-chips" role="group" aria-labelledby="light-or-dark">
    <button
      v-for="m in MODES"
      :key="m.value"
      type="button"
      :aria-pressed="theme === m.value"
      :data-mode="m.value"
      @click="setTheme(m.value)"
    >
      <component :is="m.icon" />{{ m.label }}
    </button>
  </div>
</template>
