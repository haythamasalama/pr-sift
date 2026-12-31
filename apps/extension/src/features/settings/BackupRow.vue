<script setup lang="ts">
import { onBeforeUnmount, shallowRef, useTemplateRef } from 'vue'
import { Download, Upload } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { createBackup, readBackup, restoreBackup, type Counts } from '../../lib/backup'
import RowNote from './RowNote.vue'
import SettingsRow from './SettingsRow.vue'

const picker = useTemplateRef<HTMLInputElement>('picker')
const busy = shallowRef(false)
interface Notice {
  text: string
  /** What was in the file, for who rests on it. */
  detail?: string
  failed?: boolean
}
const notice = shallowRef<Notice>()
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))

const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`
const summary = ({ notes, viewed }: Counts) => `${plural(notes, 'note')}, ${plural(viewed, 'viewed file')} and your settings`

const NOT_A_BACKUP = 'Not a PR Sift backup. Nothing changed.'

async function run(task: () => Promise<Notice>, problem: string) {
  if (busy.value) return
  clearTimeout(timer)
  busy.value = true
  notice.value = undefined
  try {
    notice.value = await task()
  } catch {
    notice.value = { text: problem, failed: true }
  } finally {
    busy.value = false
  }
  // A failure stays to be read. What worked says so and goes.
  if (!notice.value?.failed) timer = setTimeout(() => (notice.value = undefined), 2500)
}

const exportData = () =>
  run(async () => {
    const { text, counts } = await createBackup()
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `pr-sift-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    return { text: 'Exported', detail: summary(counts) }
  }, 'Could not export. Reload and try again.')

function importData(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  void run(async () => {
    const data = readBackup(await file.text())
    if (!data) return { text: NOT_A_BACKUP, failed: true }
    return { text: 'Imported', detail: summary(await restoreBackup(data)) }
  }, 'Chrome could not save it. Nothing changed.')
}
</script>

<template>
  <SettingsRow label="Backup">
    <template v-if="notice" #note
      ><RowNote :failed="notice.failed" :title="notice.detail">{{ notice.text }}</RowNote></template
    >
    <Button variant="outline" class="set-b" :disabled="busy" @click="exportData"><Download /> Export</Button>
    <Button variant="outline" class="set-b" :disabled="busy" @click="picker?.click()"><Upload /> Import</Button>
    <input ref="picker" type="file" accept="application/json,.json" class="hidden" aria-label="Backup file" @change="importData" />
  </SettingsRow>
</template>
