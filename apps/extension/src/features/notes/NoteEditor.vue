<script setup lang="ts">
import { onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { ExternalLink } from '@lucide/vue'
import { TOOL_ICON } from '@/components/controls'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { LineRange } from '@pr-sift/core'
import type { DiffRow, Note } from '../../lib/types'
import CodeQuote from './CodeQuote.vue'
import NoteLines from './NoteLines.vue'
import { NOTE_CARD, NOTE_GROUND, NOTE_QUOTE, NOTE_SAVE } from './noteShape'

const {
  file = '',
  quote = '',
  rows,
  side,
  range,
} = defineProps<{ file?: string; quote?: string; rows?: DiffRow[]; side?: Note['side']; range?: LineRange }>()
const emit = defineEmits<{ save: [text: string, range: LineRange | undefined]; cancel: []; openGithub: []; range: [range: LineRange] }>()
const text = defineModel<string>('text', { default: '' })

const current = shallowRef<LineRange | undefined>(range)
watch(
  () => range,
  (now) => (current.value = now),
)
const area = useTemplateRef<{ $el: HTMLTextAreaElement }>('area')
const focus = () => area.value?.$el.focus()
onMounted(focus)

function move(to: LineRange) {
  current.value = to
  emit('range', to)
}

function save() {
  if (text.value.trim()) emit('save', text.value.trim(), current.value)
}
</script>

<template>
  <div :class="NOTE_GROUND">
    <div :class="NOTE_CARD" class="transition-colors focus-within:border-foreground/30">
      <CodeQuote v-if="quote" :code="quote" :filename="file" :class="NOTE_QUOTE" class="mx-2 mt-2" />
      <Textarea
        ref="area"
        v-model="text"
        rows="2"
        dir="auto"
        placeholder="Private note, only you see it"
        aria-label="Private note"
        class="min-h-14 resize-none border-0 bg-transparent px-3 pt-2.5 pb-1 text-[13px] leading-5 md:text-[13px] dark:bg-transparent"
        @keydown.enter.ctrl.prevent="save"
        @keydown.enter.meta.prevent="save"
        @keydown.esc.stop="emit('cancel')"
      />
      <div class="flex items-center gap-1.5 p-2">
        <NoteLines
          v-if="rows && side && current"
          :model-value="current"
          :rows="rows"
          :side="side"
          @update:model-value="move"
          @closed="focus"
        />
        <span class="flex-1" />
        <Button
          variant="ghost"
          size="icon-sm"
          :class="TOOL_ICON"
          title="Open this line on GitHub"
          aria-label="Open this line on GitHub"
          @click="emit('openGithub')"
        >
          <ExternalLink />
        </Button>
        <Button size="sm" variant="outline" @click="emit('cancel')">Cancel</Button>
        <Button size="sm" :class="NOTE_SAVE" title="Ctrl or ⌘ and Enter" :disabled="!text.trim()" @click="save">Save note</Button>
      </div>
    </div>
  </div>
</template>
