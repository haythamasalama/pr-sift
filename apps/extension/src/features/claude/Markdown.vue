<script setup lang="ts">
import { computed } from 'vue'
import { parseMarkdown } from '@pr-sift/core'
import CodeQuote from '../notes/CodeQuote.vue'

const { text } = defineProps<{ text: string }>()
const blocks = computed(() => parseMarkdown(text))
// The highlighter picks the language from a file name.
const asFile = (lang: string) => `snippet.${lang || 'txt'}`
</script>

<template>
  <div class="flex min-w-0 flex-col gap-2 text-[13px] leading-relaxed break-words">
    <template v-for="(block, i) in blocks" :key="i">
      <pre
        v-if="block.type === 'code'"
        class="overflow-x-auto rounded-md border bg-muted/40 px-3 py-2"
      ><CodeQuote :code="block.text" :filename="asFile(block.lang)" class="whitespace-pre" /></pre>
      <ul v-else-if="block.type === 'list' && !block.ordered" class="flex list-disc flex-col gap-1 pl-5">
        <li v-for="(item, j) in block.items" :key="j"><MdLine :inline="item" /></li>
      </ul>
      <ol v-else-if="block.type === 'list'" class="flex list-decimal flex-col gap-1 pl-5">
        <li v-for="(item, j) in block.items" :key="j"><MdLine :inline="item" /></li>
      </ol>
      <p v-else-if="block.type === 'h'" class="pt-1 font-semibold"><MdLine :inline="block.inline" /></p>
      <p v-else-if="block.type === 'quote'" class="border-l-2 pl-3 text-muted-foreground"><MdLine :inline="block.inline" /></p>
      <p v-else><MdLine :inline="block.inline" /></p>
    </template>
    <slot />
  </div>
</template>

<script lang="ts">
import { defineComponent, h, type PropType } from 'vue'
import type { MdInline } from '@pr-sift/core'

const MdLine = defineComponent({
  props: { inline: { type: Array as PropType<MdInline[]>, required: true } },
  setup(props) {
    return () =>
      props.inline.map((part) => {
        if (part.t === 'code') return h('code', { class: 'rounded-sm bg-muted px-1 py-px font-mono text-[12px]' }, part.text)
        if (part.t === 'strong') return h('strong', { class: 'font-semibold' }, part.text)
        if (part.t === 'em') return h('em', part.text)
        if (part.t === 'link')
          return h('a', { href: part.href, target: '_blank', rel: 'noopener noreferrer', class: 'underline underline-offset-2' }, part.text)
        return part.text
      })
  },
})
</script>
