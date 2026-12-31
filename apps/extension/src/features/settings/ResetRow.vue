<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { CircleCheck, RotateCcw } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import SettingsRow from './SettingsRow.vue'

const { reset } = defineProps<{ reset: () => Promise<unknown> }>()

const asked = shallowRef(false)
const done = shallowRef(false)
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

async function press() {
  clearTimeout(timer)
  if (asked.value) {
    asked.value = false
    await reset()
    done.value = true
  } else {
    done.value = false
    asked.value = true
  }
  timer = setTimeout(() => (asked.value = done.value = false), 4000)
}
</script>

<template>
  <SettingsRow label="Reset to defaults">
    <!-- What it leaves alone is worth a word only at the moment it counts. -->
    <template v-if="asked || done" #description>
      <span role="status" class="inline-flex items-center gap-1.5">
        <template v-if="done"><CircleCheck class="size-3.5 text-success-fg" /> Settings reset to defaults</template>
        <template v-else>Your token, notes and viewed files stay.</template>
      </span>
    </template>
    <Button :variant="asked ? 'destructive' : 'outline'" size="sm" @click="press">
      <RotateCcw /> {{ asked ? 'Click again to reset' : 'Reset' }}
    </Button>
  </SettingsRow>
</template>
