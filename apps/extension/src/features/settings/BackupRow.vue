<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'
import { CircleCheck, Download, TriangleAlert, Upload } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { createBackup, readBackup, restoreBackup, type Counts } from '../../lib/backup'
import SettingsRow from './SettingsRow.vue'

const picker = useTemplateRef<HTMLInputElement>('picker')
const busy = shallowRef(false)
const notice = shallowRef<{ text: string; failed?: boolean }>()

const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`
const summary = ({ notes, viewed }: Counts) => `${plural(notes, 'note')}, ${plural(viewed, 'viewed file')} and your settings`

const NOT_A_BACKUP = 'Nothing was imported. Pick a file that PR Sift exported.'

async function run(task: () => Promise<{ text: string; failed?: boolean }>, problem: string) {
  if (busy.value) return
  busy.value = true
  notice.value = undefined
  try {
    notice.value = await task()
  } catch {
    notice.value = { text: problem, failed: true }
  } finally {
    busy.value = false
  }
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
    return { text: `Exported ${summary(counts)}.` }
  }, 'Could not export. Reload the page and try again.')

function importData(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  void run(async () => {
    const data = readBackup(await file.text())
    if (!data) return { text: NOT_A_BACKUP, failed: true }
    return { text: `Imported ${summary(await restoreBackup(data))}.` }
  }, 'Chrome could not save the backup. What you had is unchanged.')
}
</script>

<template>
  <SettingsRow label="Backup">
    <template #description>
      <span aria-live="polite" class="inline-flex items-start gap-1.5">
        <template v-if="notice">
          <TriangleAlert v-if="notice.failed" class="mt-px size-3.5 shrink-0 text-destructive" />
          <CircleCheck v-else class="mt-px size-3.5 shrink-0 text-success-fg" />
          {{ notice.text }}
        </template>
        <template v-else>Notes, viewed files and settings in one file, without your token. Importing adds to what you have.</template>
      </span>
    </template>
    <div class="flex gap-2">
      <Button variant="outline" size="sm" :disabled="busy" @click="exportData"><Download /> Export</Button>
      <Button variant="outline" size="sm" :disabled="busy" @click="picker?.click()"><Upload /> Import</Button>
      <input ref="picker" type="file" accept="application/json,.json" class="hidden" aria-label="Backup file" @change="importData" />
    </div>
  </SettingsRow>
</template>
