<script setup lang="ts">
import { shallowRef } from 'vue'
import { CircleAlert } from '@lucide/vue'
import type { PullItem } from '@pr-sift/core'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { closePull } from './github'

const { pull } = defineProps<{ pull: PullItem }>()
const emit = defineEmits<{ cancel: []; closed: [] }>()

const busy = shallowRef(false)
const error = shallowRef('')
const alsoBranch = shallowRef(false)

async function confirm() {
  busy.value = true
  error.value = ''
  try {
    await closePull(pull, alsoBranch.value)
    emit('closed')
  } catch (e) {
    error.value = e instanceof Error ? e.message.replace(/^\d+: /, '') : String(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Dialog :open="true" @update:open="(open) => !open && emit('cancel')">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Close #{{ pull.number }}?</DialogTitle>
        <DialogDescription>It closes without merging. You can reopen it on GitHub.</DialogDescription>
      </DialogHeader>
      <label v-if="pull.canPush && pull.sameRepo" class="flex items-center gap-2 text-sm">
        <Checkbox :model-value="alsoBranch" @update:model-value="(v) => (alsoBranch = v === true)" />
        <span class="min-w-0 break-words"
          >Also delete the branch <code class="font-mono text-xs break-all">{{ pull.branch }}</code></span
        >
      </label>
      <Alert v-if="error" variant="destructive">
        <CircleAlert />
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>
      <DialogFooter>
        <Button variant="outline" @click="emit('cancel')">Cancel</Button>
        <Button variant="destructive" :disabled="busy" @click="confirm"><Spinner v-if="busy" /> Close pull request</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
