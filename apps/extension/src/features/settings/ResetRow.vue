<script setup lang="ts">
import { nextTick, onBeforeUnmount, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@/components/ui/button'
import RowNote from './RowNote.vue'
import SettingsRow from './SettingsRow.vue'

const { reset } = defineProps<{ reset: () => Promise<unknown> }>()

const state = shallowRef<'idle' | 'asked' | 'done'>('idle')
const row = useTemplateRef<InstanceType<typeof SettingsRow>>('row')
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

/** The button that was pressed goes, so the keyboard moves on to the one in its place. */
async function show(next: 'idle' | 'asked' | 'done') {
  clearTimeout(timer)
  state.value = next
  await nextTick()
  ;(row.value?.$el as HTMLElement | undefined)?.querySelector('button')?.focus()
}

async function run() {
  await reset()
  await show('done')
  timer = setTimeout(() => (state.value = 'idle'), 2500)
}
</script>

<template>
  <SettingsRow ref="row" label="Reset to defaults">
    <template v-if="state !== 'idle'" #note>
      <!-- What it leaves alone is worth a word only at the moment it counts. -->
      <p v-if="state === 'asked'" role="status">Your token, notes and viewed files stay.</p>
      <RowNote v-else>Done</RowNote>
    </template>
    <template v-if="state === 'asked'">
      <Button variant="ghost" class="set-b set-ghost" @click="show('idle')">Cancel</Button>
      <Button variant="outline" class="set-b set-red" @click="run">Reset</Button>
    </template>
    <Button v-else variant="outline" class="set-b" @click="show('asked')">Reset</Button>
  </SettingsRow>
</template>
