<script setup lang="ts">
import { nextTick, shallowRef, useTemplateRef } from 'vue'
import { Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TOOL } from '@/components/controls'

const emit = defineEmits<{ add: [ext: string] }>()

const adding = shallowRef(false)
const draft = shallowRef('')
const input = useTemplateRef<{ $el: HTMLInputElement }>('input')

async function start() {
  adding.value = true
  await nextTick()
  input.value?.$el.focus()
}

function submit() {
  if (draft.value.trim()) emit('add', draft.value)
  draft.value = ''
  adding.value = false
}
</script>

<template>
  <Input
    v-if="adding"
    ref="input"
    v-model="draft"
    placeholder=".blade.php"
    aria-label="File type"
    class="h-6 w-28 rounded-md px-2 font-mono text-xs md:text-xs"
    @keydown.enter="submit"
    @keydown.esc.stop="adding = false"
    @blur="submit"
  />
  <Button v-else variant="ghost" size="xs" :class="[TOOL, 'h-6 px-[7px]']" title="Add a file type, e.g. .blade.php" @click="start">
    <Plus /><span class="sr-only">type</span>
  </Button>
</template>
