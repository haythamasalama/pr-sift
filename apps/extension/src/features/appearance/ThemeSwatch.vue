<script setup lang="ts">
import type { ThemeStyle } from '../../lib/types'
import { themeAttrs } from './useAppearance'

/** A small tile in a theme's own colours. */
const { name, dark } = defineProps<{ name: ThemeStyle; dark: boolean }>()
</script>

<template>
  <span
    class="ps-root flex h-5 w-9 shrink-0 items-center justify-center gap-0.5 rounded-[3px] border bg-background"
    style="z-index: auto"
    :class="{ dark }"
    v-bind="themeAttrs(name)"
    aria-hidden="true"
    ><span class="h-1.5 w-2.5 rounded-[2px] border bg-muted" /><span class="h-1.5 w-3 rounded-[2px] bg-primary"
  /></span>
</template>
