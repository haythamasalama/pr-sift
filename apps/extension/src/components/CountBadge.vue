<script setup lang="ts">
/** How many there are, beside a name. Every bare number in PR Sift is one of these, so numbers stand apart from words. */
const {
  count,
  on = false,
  filled = false,
  hued = false,
} = defineProps<{
  count: number | string
  /** The name is the chosen one of a group. */
  on?: boolean
  /** It sits on a button that is itself filled with ink or a colour. */
  filled?: boolean
  /** It takes the colour of the chip it sits on, `--hue`. */
  hued?: boolean
}>()
</script>

<template>
  <span
    data-count
    class="relative inline-flex h-[18px] min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 font-sans text-[11px] font-(--count-weight) tracking-normal tabular-nums in-data-[size=xs]:h-4 in-data-[size=xs]:min-w-4 in-data-[size=xs]:px-1 in-data-[size=xs]:text-[10px]"
    :class="
      filled
        ? 'bg-background text-foreground'
        : hued
          ? 'bg-(--hue) text-background'
          : on
            ? 'bg-primary text-primary-foreground'
            : 'bg-(--count) text-(--count-ink)'
    "
    >{{ count }}</span
  >
</template>
