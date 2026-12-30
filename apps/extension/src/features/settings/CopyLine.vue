<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { Check, Copy } from '@lucide/vue'
import { Button } from '@/components/ui/button'

const { text, label, mono = false } = defineProps<{ text: string; label: string; mono?: boolean }>()

const copied = shallowRef(false)
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

async function copy() {
  await navigator.clipboard.writeText(text)
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <div class="flex min-w-0 items-start gap-2 rounded-md border border-(--edge) bg-muted py-1 pr-1 pl-3">
    <pre v-if="mono" class="min-w-0 flex-1 py-1.5 font-mono text-xs leading-4 break-all whitespace-pre-wrap" data-copy-text>{{ text }}</pre>
    <p v-else class="min-w-0 flex-1 py-1.5 text-xs leading-4" data-copy-text>{{ text }}</p>
    <Button variant="ghost" size="icon-sm" :aria-label="copied ? 'Copied' : label" @click="copy">
      <Check v-if="copied" class="text-success-fg" /><Copy v-else />
    </Button>
  </div>
</template>
