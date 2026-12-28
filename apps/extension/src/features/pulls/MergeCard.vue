<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { CircleAlert, GitMerge } from '@lucide/vue'
import { MERGE_ACTIONS, formatPerson } from '@pr-sift/core'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import type { PrRef } from '../../lib/types'
import ActionAlert from '../review/ActionAlert.vue'
import FixButton from '../review/FixButton.vue'
import { useQuickMerge } from '../quick-merge/useQuickMerge'

// What a merge from the list would do, asked of GitHub only once the card is open.
const { pr, base } = defineProps<{ pr: PrRef; base: string }>()
const emit = defineEmits<{ cancel: []; merged: [sha: string] }>()

const { plan, mergeable, loading, busy, error, load, submit } = useQuickMerge(pr)
const action = computed(() => (plan.value ? MERGE_ACTIONS[plan.value.method] : 'Merge'))
onMounted(load)

async function confirm() {
  const sha = await submit()
  if (sha) emit('merged', sha)
}
</script>

<template>
  <div v-if="!plan && !error" role="status" aria-label="Loading the merge details" class="flex flex-col gap-2">
    <Skeleton class="h-4 w-32" /><Skeleton class="h-3 w-52" /><Skeleton class="h-14 w-full" /><Skeleton class="ml-auto h-8 w-36" />
  </div>
  <template v-else>
    <div class="flex flex-col gap-0.5">
      <p class="font-medium">{{ action }}</p>
      <p class="text-xs text-muted-foreground">
        #{{ pr.number }} goes into {{ base }}{{ plan && plan.method !== 'rebase' ? ' with this commit.' : '.' }}
      </p>
    </div>
    <template v-if="plan">
      <div v-if="plan.method !== 'rebase'" class="flex flex-col gap-1.5 rounded-md border bg-muted p-2">
        <p class="text-xs font-medium break-words">{{ plan.title }}</p>
        <pre v-if="plan.message" class="max-h-40 overflow-y-auto font-mono text-xs whitespace-pre-wrap text-muted-foreground">{{
          plan.message
        }}</pre>
      </div>
      <p v-else class="text-xs text-muted-foreground">A rebase keeps every commit and its co-authors as they are.</p>
      <div v-if="plan.leftOut.length" class="flex flex-col gap-1">
        <p class="text-xs font-medium">Left out</p>
        <ul class="flex flex-col gap-0.5">
          <li v-for="person in plan.leftOut" :key="person.email" class="font-mono text-xs break-all text-muted-foreground line-through">
            {{ formatPerson(person) }}
          </li>
        </ul>
      </div>
    </template>
    <ActionAlert v-if="error" :problem="error" />
    <Alert v-else-if="!loading && !mergeable">
      <CircleAlert />
      <AlertDescription>GitHub can’t merge this pull request right now.</AlertDescription>
    </Alert>
    <div class="flex justify-end gap-2">
      <Button variant="outline" size="sm" @click="emit('cancel')">Cancel</Button>
      <FixButton v-if="error?.fix" :fix="error.fix" :pr="pr" @used="emit('cancel')" />
      <Button v-else variant="success" size="sm" :disabled="busy || loading || !mergeable" @click="confirm">
        <Spinner v-if="busy || loading" /><GitMerge v-else />
        {{ action }}
      </Button>
    </div>
  </template>
</template>
