<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { CircleAlert } from '@lucide/vue'
import type { PullItem } from '@pr-sift/core'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { reason } from '../review/github'
import { closePull } from './github'
import { usePullBatch } from './usePullBatch'

const props = defineProps<{ pulls: PullItem[] }>()
const emit = defineEmits<{ cancel: []; closed: [pull: PullItem]; done: [] }>()

const many = props.pulls.length > 1
const alsoBranch = shallowRef(false)
const ownBranch = (pull: PullItem) => pull.canPush && pull.sameRepo
// Kept as they were when asked: the list behind drops each one as it closes.
const {
  left,
  busy,
  problems,
  nameOf: name,
  run,
} = usePullBatch(
  props.pulls,
  async (pull) => {
    const kept = await closePull(pull, alsoBranch.value && ownBranch(pull))
    emit('closed', pull)
    return kept
  },
  reason,
)
const branches = computed(() => left.value.filter(ownBranch))

async function confirm() {
  if (await run()) emit('done')
}
</script>

<template>
  <Dialog :open="true" @update:open="(open) => !open && !busy && emit('cancel')">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle v-if="!left.length">Closed</DialogTitle>
        <DialogTitle v-else>Close {{ left.length === 1 ? name(left[0]!) : `${left.length} pull requests` }}?</DialogTitle>
        <DialogDescription v-if="left.length"
          >{{ left.length === 1 ? 'It closes' : 'They close' }} without merging. You can reopen {{ left.length === 1 ? 'it' : 'them' }} on
          GitHub.</DialogDescription
        >
        <DialogDescription v-else>Something is left to do on GitHub.</DialogDescription>
      </DialogHeader>
      <ul v-if="many && left.length" class="max-h-52 divide-y divide-accent overflow-y-auto rounded-md border text-sm">
        <li v-for="pull in left" :key="pull.url" class="flex flex-col gap-0.5 px-3 py-2">
          <span class="flex min-w-0 gap-2"
            ><span class="shrink-0 text-muted-foreground tabular-nums">{{ name(pull) }}</span
            ><span class="truncate" :title="pull.title">{{ pull.title }}</span></span
          >
          <code v-if="alsoBranch && ownBranch(pull)" class="font-mono text-xs break-all text-destructive">{{ pull.branch }}</code>
        </li>
      </ul>
      <label v-if="branches.length" class="flex items-center gap-2 text-sm">
        <Checkbox :model-value="alsoBranch" :disabled="busy" @update:model-value="(v) => (alsoBranch = v === true)" />
        <span v-if="many">Also delete {{ branches.length === 1 ? 'the branch' : `the ${branches.length} branches` }}</span>
        <span v-else class="min-w-0 break-words"
          >Also delete the branch <code class="font-mono text-xs break-all">{{ branches[0]!.branch }}</code></span
        >
      </label>
      <Alert v-if="problems.length" variant="destructive">
        <CircleAlert />
        <AlertDescription class="whitespace-pre-line">{{
          problems.map(({ pull, text }) => (many ? `${name(pull)}: ${text}` : text)).join('\n')
        }}</AlertDescription>
      </Alert>
      <DialogFooter>
        <Button variant="outline" :disabled="busy" @click="emit('cancel')">{{ left.length ? 'Cancel' : 'Done' }}</Button>
        <Button v-if="left.length" variant="destructive" :disabled="busy" @click="confirm"
          ><Spinner v-if="busy" /> Close {{ left.length === 1 ? 'pull request' : `${left.length} pull requests` }}</Button
        >
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
