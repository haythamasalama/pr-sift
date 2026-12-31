<script setup lang="ts">
import { Search, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SEARCH } from './controls'

/** The box over a list. What is bound to it lands on the input itself, except the class. */
defineOptions({ inheritAttrs: false })
const { label } = defineProps<{ label: string }>()
const words = defineModel<string>({ required: true })

/** Escape empties the box first. Only with nothing in it does it close what is around. */
function onEscape(e: KeyboardEvent) {
  if (!words.value) return
  e.stopPropagation()
  words.value = ''
}
</script>

<template>
  <div class="relative flex min-w-0 items-center" :class="$attrs.class as string">
    <Search class="pointer-events-none absolute left-[11px] size-[15px] text-muted-foreground" />
    <Input
      v-model="words"
      :placeholder="label"
      :aria-label="label"
      v-bind="{ ...$attrs, class: [SEARCH, words ? 'pr-9' : 'pr-2.5'].join(' ') }"
      @keydown.esc="onEscape"
    />
    <Button
      v-if="words"
      variant="ghost"
      size="icon-xs"
      class="absolute right-1.5 text-muted-foreground"
      aria-label="Clear search"
      title="Clear"
      @click="words = ''"
      ><X
    /></Button>
  </div>
</template>
