<script setup lang="ts">
import type { ThemeStyle } from '../../lib/types'
import { themeAttrs } from './useAppearance'

/** A theme in small: its bar beside its page, its letters, and its main colour in its own corners. */
const {
  name,
  dark,
  large = false,
} = defineProps<{
  name: ThemeStyle
  dark: boolean
  /** As wide as its place, with the shape of a window. */
  large?: boolean
}>()
</script>

<template>
  <span
    class="ps-root flex shrink-0 items-center overflow-hidden rounded-[min(var(--radius),7px)] border border-input bg-background leading-none font-medium text-foreground"
    style="z-index: auto"
    :class="[large ? 'h-11 w-full text-[13px]' : 'h-6 w-14 text-[11px]', { dark }]"
    v-bind="themeAttrs(name)"
    aria-hidden="true"
    ><span class="flex h-full flex-1 items-center justify-center bg-toolbar">Aa</span
    ><span class="flex h-full flex-1 items-center justify-center"
      ><span class="h-2.5 w-[13px] rounded-[min(var(--radius),4px)] bg-primary" /></span
  ></span>
</template>
