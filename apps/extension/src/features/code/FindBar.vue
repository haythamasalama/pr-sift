<script setup lang="ts">
import { computed, nextTick, onMounted, useTemplateRef } from 'vue'
import { ChevronDown, ChevronUp, Search, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'

/** Walks what was found: the matches in the open file or, with `name`, the places that use a function. */
const {
  name = '',
  label = 'Find in this file',
  at,
  total,
} = defineProps<{
  name?: string
  label?: string
  /** Counted from 1. */
  at: number
  total: number
}>()
const words = defineModel<string>({ default: '' })
const emit = defineEmits<{ step: [by: 1 | -1]; close: [] }>()

const count = computed(() => {
  if (total) return `${at.toLocaleString()} of ${total.toLocaleString()}`
  return !name && words.value ? 'No results' : ''
})

const box = useTemplateRef<HTMLInputElement>('box')
async function focus() {
  await nextTick()
  box.value?.focus()
  box.value?.select()
}
onMounted(focus)
defineExpose({ focus })

const STEP = 'size-[26px] shrink-0 rounded-md text-muted-foreground hover:text-foreground [&_svg:not([class*=size-])]:size-3.5'
</script>

<template>
  <div
    class="mr-1 flex h-8 min-w-0 shrink items-center rounded-lg border border-(--edge) bg-field pr-[3px] pl-2.5 text-muted-foreground focus-within:border-foreground/30"
    :class="name ? '' : 'w-[300px] min-w-[220px]'"
    :role="name ? 'group' : 'search'"
    :aria-label="name ? `Uses of ${name}` : label"
    @keydown.esc.stop="emit('close')"
  >
    <span v-if="name" class="truncate font-mono text-xs font-medium text-foreground">{{ name }}</span>
    <template v-else>
      <Search class="size-3.5 shrink-0" />
      <input
        ref="box"
        v-model="words"
        data-find
        :placeholder="label"
        :aria-label="label"
        autocomplete="off"
        spellcheck="false"
        class="h-full min-w-0 flex-1 bg-transparent px-2 text-[13px] text-foreground outline-hidden placeholder:text-muted-foreground"
        @keydown.enter.prevent="emit('step', $event.shiftKey ? -1 : 1)"
      />
    </template>
    <span aria-live="polite" class="shrink-0 px-1.5 text-[11px] whitespace-nowrap tabular-nums" :class="name ? 'pl-2.5' : ''">{{
      count
    }}</span>
    <Button
      variant="ghost"
      size="icon-xs"
      :class="STEP"
      :disabled="!total"
      :title="name ? 'Previous use' : 'Previous'"
      :aria-label="name ? 'Previous use' : 'Previous match'"
      @click="emit('step', -1)"
      ><ChevronUp
    /></Button>
    <Button
      variant="ghost"
      size="icon-xs"
      :class="STEP"
      :disabled="!total"
      :title="name ? 'Next use' : 'Next'"
      :aria-label="name ? 'Next use' : 'Next match'"
      @click="emit('step', 1)"
      ><ChevronDown
    /></Button>
    <Button variant="ghost" size="icon-xs" :class="STEP" title="Close" aria-label="Close" @click="emit('close')"><X /></Button>
  </div>
</template>
