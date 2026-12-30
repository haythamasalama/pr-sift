<script setup lang="ts">
import { Check } from '@lucide/vue'
import type { ThemeStyle } from '../../lib/types'
import { themeAttrs } from '../appearance/useAppearance'

// A small window in the theme's own tokens: its corners, its font and its colors, never a copy of them.
defineProps<{ value: ThemeStyle; code: string; dark: boolean }>()
</script>

<template>
  <span class="ps-root look-mini" :class="{ dark }" v-bind="themeAttrs(value, code)" aria-hidden="true">
    <span class="look-mini-bar"
      ><b>#482</b><i><Check />Approve</i></span
    >
    <span class="look-mini-body">
      <span class="look-mini-tree"><i /><i /><i /><i /></span>
      <span class="look-mini-code">
        <span><em>if</em> (<u>isNoise</u>)</span>
        <span data-line="del">- <em>read</em> <s>'all'</s></span>
        <span data-line="add">+ <em>skip</em> <s>'it'</s></span>
      </span>
    </span>
  </span>
</template>
