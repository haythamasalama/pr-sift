<script setup lang="ts">
import { codeFor, themeAttrs, useAppearance } from './useAppearance'

/** Four of a code theme's colours, in the theme and mode on screen. */
const { name } = defineProps<{ name: string }>()
const { dark, themeStyle } = useAppearance()
const DOTS = ['bg-(--hl-keyword)', 'bg-(--hl-entity)', 'bg-(--hl-string)', 'bg-(--hl-constant)']
</script>

<template>
  <span
    class="ps-root flex gap-[3px]"
    style="z-index: auto"
    :class="{ dark }"
    v-bind="themeAttrs(themeStyle, codeFor(name, dark))"
    aria-hidden="true"
  >
    <span v-for="d in DOTS" :key="d" class="size-2 rounded-full" :class="d" />
  </span>
</template>
