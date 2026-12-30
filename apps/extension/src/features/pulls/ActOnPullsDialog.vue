<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Check, CircleAlert, GitMerge } from '@lucide/vue'
import { MERGE_ACTIONS, type PullItem } from '@pr-sift/core'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import FixButton from '../review/FixButton.vue'
import { submitReview } from '../review/actions'
import { explain, problemOf, type Fix } from '../review/problem'
import { usePullList } from './context'
import { mergePull } from './mergePull'
import { usePullBatch } from './usePullBatch'

// Approves or merges the ticked pull requests, after naming each one.
const props = defineProps<{ action: 'approve' | 'merge'; pulls: PullItem[]; skipped: number }>()
const emit = defineEmits<{ cancel: []; done: [] }>()
const { method, reviewed, finished } = usePullList()

const merging = props.action === 'merge'
const comment = shallowRef('')
const fix = shallowRef<Fix>()

const { left, busy, problems, nameOf, run } = usePullBatch(
  props.pulls,
  async (pull) => {
    if (merging) return finished(pull, { kind: 'merged', sha: await mergePull(pull) })
    await submitReview({ owner: pull.owner, repo: pull.repo, number: pull.number }, pull.headSha, 'APPROVE', comment.value)
    reviewed(pull, 'APPROVE')
  },
  (error) => {
    const { title, text, fix: step } = explain(error, merging ? 'merge' : 'review')
    if (step === 'token' || step === 'reload') fix.value = step
    return title ? `${title} ${text}` : text
  },
)

// The next one would fail the same way.
const STOPS = new Set(['token', 'limit', 'updated', 'offline'])
const verb = computed(() => (merging ? MERGE_ACTIONS[method.value] : 'Approve'))
const count = computed(() => (left.value.length === 1 ? nameOf(left.value[0]!) : `${left.value.length} pull requests`))
const about = computed(() => {
  const what = merging
    ? 'Each one goes in with its usual commit message, one after another. This can’t be undone here.'
    : 'Your comment, if you write one, goes on each of them.'
  if (!props.skipped) return what
  const why = merging ? 'can’t be merged right now' : 'can’t be approved by you: your own, a draft, or already approved'
  return `${what} ${props.skipped} selected ${why}, so ${props.skipped === 1 ? 'it is' : 'they are'} left out.`
})

async function confirm() {
  fix.value = undefined
  if (await run((error) => STOPS.has(problemOf(error).kind))) emit('done')
}
</script>

<template>
  <Dialog :open="true" @update:open="(open) => !open && !busy && emit('cancel')">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ verb }} {{ count }}?</DialogTitle>
        <DialogDescription>{{ about }}</DialogDescription>
      </DialogHeader>
      <ul class="max-h-52 divide-y divide-border overflow-y-auto rounded-md border text-sm">
        <li v-for="pull in left" :key="pull.url" class="flex min-w-0 gap-2 px-3 py-2">
          <span class="shrink-0 text-muted-foreground tabular-nums">{{ nameOf(pull) }}</span>
          <span class="min-w-0 flex-1 truncate" :title="pull.title">{{ pull.title }}</span>
          <code v-if="merging" class="max-w-28 shrink-0 truncate font-mono text-xs leading-5 text-muted-foreground" :title="pull.base"
            >into {{ pull.base }}</code
          >
        </li>
      </ul>
      <Textarea
        v-if="!merging"
        v-model="comment"
        aria-label="Comment"
        rows="3"
        class="max-h-40 min-h-16 resize-none text-sm"
        placeholder="Comment (optional)"
        :disabled="busy"
        @keydown.enter.ctrl.prevent="confirm"
        @keydown.enter.meta.prevent="confirm"
      />
      <Alert v-if="problems.length" variant="destructive">
        <CircleAlert />
        <AlertDescription class="max-h-40 overflow-y-auto whitespace-pre-line">{{
          problems.map(({ pull, text }) => (pulls.length > 1 ? `${nameOf(pull)}: ${text}` : text)).join('\n')
        }}</AlertDescription>
      </Alert>
      <DialogFooter>
        <Button variant="outline" :disabled="busy" @click="emit('cancel')">Cancel</Button>
        <FixButton v-if="fix" :fix="fix" :pr="left[0]!" @used="fix = undefined" />
        <Button v-else variant="success" :disabled="busy" @click="confirm"
          ><Spinner v-if="busy" /><GitMerge v-else-if="merging" /><Check v-else /> {{ verb }}
          {{ left.length === 1 ? '' : left.length }}</Button
        >
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
