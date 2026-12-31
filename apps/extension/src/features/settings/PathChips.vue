<script setup lang="ts">
import { nextTick, shallowRef } from 'vue'
import { X } from '@lucide/vue'

/** A list of paths, names or emails as chips. The last place is a field: Enter, or leaving it, adds what was typed. */
const {
  label,
  addLabel,
  placeholder = '+ Add path',
} = defineProps<{
  label: string
  addLabel: string
  placeholder?: string
}>()
const model = defineModel<string[]>({ required: true })

const draft = shallowRef('')

function add(values: string[]) {
  const fresh = [...new Set(values.map((v) => v.trim()))].filter((v) => v && !model.value.includes(v))
  if (fresh.length) model.value = [...model.value, ...fresh]
}

function commit() {
  add([draft.value])
  draft.value = ''
}

/** A list copied from a file goes in as a chip a line. */
function paste(event: ClipboardEvent) {
  const lines = event.clipboardData?.getData('text').split('\n') ?? []
  if (lines.length < 2) return
  event.preventDefault()
  add(lines)
}

async function remove(item: string, event: Event) {
  const list = (event.currentTarget as HTMLElement).closest('ul')
  const at = model.value.indexOf(item)
  model.value = model.value.filter((value) => value !== item)
  await nextTick()
  // The button that was pressed is gone, so the keyboard goes on from the chip in its place, or from the field.
  const next = list?.querySelectorAll<HTMLElement>('button, input')[at]
  if (document.activeElement === document.body || !list?.contains((list.getRootNode() as ShadowRoot).activeElement)) next?.focus()
}
</script>

<template>
  <ul class="set-paths" :aria-label="label">
    <li v-for="item in model" :key="item" class="set-path">
      <code :title="item.length > 48 ? item : undefined">{{ item }}</code>
      <button type="button" :aria-label="`Remove ${item}`" @click="remove(item, $event)"><X /></button>
    </li>
    <li class="contents">
      <input
        v-model="draft"
        type="text"
        class="set-path-in"
        :aria-label="addLabel"
        :placeholder="placeholder"
        spellcheck="false"
        autocomplete="off"
        @keydown.enter.prevent="commit"
        @blur="commit"
        @paste="paste"
      />
    </li>
  </ul>
</template>
