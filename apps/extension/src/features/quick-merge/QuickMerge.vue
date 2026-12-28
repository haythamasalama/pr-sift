<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { CircleAlert, GitMerge, X } from '@lucide/vue'
import { formatPerson, MERGE_ACTIONS, mergeReadiness, type MergeReadiness } from '@pr-sift/core'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import BrandMark from '../../components/BrandMark.vue'
import BrandPulse from '../../components/BrandPulse.vue'
import { contentStylesKey } from '../../lib/shadow'
import type { PrRef } from '../../lib/types'
import { watchToken } from '../review/github'
import ActionAlert from '../review/ActionAlert.vue'
import FixButton from '../review/FixButton.vue'
import { useMergeBoxAnchor } from './useMergeBoxAnchor'
import { useQuickMerge } from './useQuickMerge'

const { pr, dark } = defineProps<{ pr: PrRef; dark: boolean }>()

const NOTICE_MS = 8000

const { target, found, enabled, height, fontSize } = useMergeBoxAnchor(inject(contentStylesKey, ''))
const { context, plan, settings, mergeable, loading, busy, error, load, submit } = useQuickMerge(pr, enabled)

const connected = shallowRef(false)
const open = shallowRef(false)
const merged = shallowRef('')
let stopToken = () => {}
let noticeTimer = 0

const BLOCKED: Partial<Record<MergeReadiness, string>> = {
  conflicts: 'Has merge conflicts',
  blocked: 'Needs an approval or required checks first',
  behind: 'Update the branch from its base first',
  draft: 'Still a draft',
}

// Like GitHub's own button, it stays in place whenever GitHub shows its merge button, disabled with the reason when it
// can't merge: no token yet, still loading, or a load that failed.
const visible = computed(() => found.value)
// GitHub's own button is the live truth: when it is green, so is this one, unless the last answer said conflicts or
// draft. Those don't clear by themselves, and the green button already asked GitHub again.
// Same height as GitHub's button next to it, which differs between the classic and the new merge box.
const sized = computed(() =>
  height.value
    ? { height: `${height.value}px`, fontSize: fontSize.value || undefined, paddingLeft: `${Math.round(height.value / 8)}px` }
    : undefined,
)
const markSize = computed(() => (height.value ? { width: `${height.value - 8}px`, height: `${height.value - 8}px` } : undefined))
const blocked = computed(() => {
  if (!connected.value) return 'Add a GitHub token in PR Sift settings'
  // GitHub's own button is the live truth: when GitHub lets you merge, so does PR Sift. Opening it loads the details
  // again if they failed, and says why if they still can't load.
  if (enabled.value) return ''
  if (!plan.value) return error.value?.title || error.value?.text || 'GitHub is still checking it'
  return BLOCKED[mergeReadiness(context.value?.mergeableState)] ?? 'GitHub is still checking it'
})
const action = computed(() => (plan.value ? MERGE_ACTIONS[plan.value.method] : ''))
const label = computed(() =>
  plan.value
    ? plan.value.withoutAi
      ? 'Merge without AI'
      : action.value
    : settings.value.leaveOutCoAuthors && settings.value.mergeMethod === 'squash'
      ? 'Merge without AI'
      : MERGE_ACTIONS[settings.value.mergeMethod],
)

// Load as soon as there is a token, before GitHub finishes drawing its merge box, so the button shows with it.
let loaded = false
watch(
  connected,
  (token) => {
    if (token && !loaded && !loading.value) {
      loaded = true
      void load()
    }
  },
  { immediate: true },
)

watch(open, (value) => {
  if (value) void load()
})

async function confirm() {
  const sha = await submit()
  if (!sha) return
  open.value = false
  merged.value = sha.slice(0, 7)
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => (merged.value = ''), NOTICE_MS)
}

onMounted(() => {
  stopToken = watchToken((present) => (connected.value = present))
})
onBeforeUnmount(() => {
  stopToken()
  clearTimeout(noticeTimer)
})
</script>

<template>
  <Teleport :to="target">
    <div v-if="visible" class="ps-root flex items-center" :class="{ dark }">
      <Popover v-model:open="open">
        <span v-if="blocked" class="inline-flex cursor-not-allowed" :title="`Can’t merge yet: ${blocked}`" tabindex="0">
          <Button
            variant="outline"
            disabled
            class="h-8 gap-2 rounded-md bg-popover pr-3 pl-1.5 align-middle text-popover-foreground shadow-xs dark:bg-popover"
            :style="sized"
          >
            <BrandPulse class="size-5" :style="markSize">
              <BrandMark class="size-3" />
            </BrandPulse>
            {{ label }}
          </Button>
        </span>
        <Skeleton
          v-else-if="!plan && loading && !enabled"
          class="h-8 w-40 rounded-md"
          :style="sized"
          aria-label="Loading the merge details"
        />
        <PopoverTrigger v-else as-child>
          <Button
            variant="outline"
            class="h-8 gap-2 rounded-md bg-popover pr-3 pl-1.5 align-middle text-popover-foreground shadow-xs hover:border-muted-foreground/40 hover:bg-secondary dark:bg-popover dark:hover:bg-secondary"
            :style="sized"
            title="Merge with PR Sift, leaving out the co-authors on your list"
          >
            <BrandPulse class="size-5" :style="markSize">
              <BrandMark class="size-3" />
            </BrandPulse>
            {{ label }}
          </Button>
        </PopoverTrigger>
        <PopoverContent v-if="!plan" align="end" side="top" class="w-96 gap-3 p-3">
          <template v-if="error && !loading">
            <ActionAlert :problem="error" />
            <div v-if="error.fix" class="flex justify-end"><FixButton :fix="error.fix" :pr="pr" @used="open = false" /></div>
          </template>
          <div v-else class="flex flex-col gap-2" aria-label="Loading the merge details">
            <Skeleton class="h-4 w-32" /><Skeleton class="h-16 w-full" /><Skeleton class="ml-auto h-8 w-36" />
          </div>
        </PopoverContent>
        <PopoverContent v-else align="end" side="top" class="w-96 gap-3 p-3">
          <div class="flex flex-col gap-0.5">
            <p class="font-medium">{{ action }}</p>
            <p class="text-xs text-muted-foreground">This commit goes to the base branch as shown.</p>
          </div>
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
          <p v-else-if="plan.method === 'merge' && plan.kept.length" class="text-xs text-muted-foreground">
            A merge commit keeps every commit as it is, so their co-authors stay in the history.
          </p>
          <ActionAlert v-if="error" :problem="error" />
          <Alert v-else-if="!loading && !mergeable">
            <CircleAlert />
            <AlertDescription>GitHub can’t merge this pull request right now.</AlertDescription>
          </Alert>
          <div class="flex justify-end gap-2">
            <Button variant="outline" size="sm" @click="open = false">Cancel</Button>
            <FixButton v-if="error?.fix" :fix="error.fix" :pr="pr" @used="error = null" />
            <Button v-else variant="success" size="sm" :disabled="busy || loading || !mergeable" @click="confirm">
              <Spinner v-if="busy || loading" />
              <GitMerge v-else />
              {{ action }}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  </Teleport>
  <div v-if="merged" class="ps-root" :class="{ dark }">
    <div
      role="status"
      class="fixed right-5 bottom-16 z-30 flex items-center gap-2 rounded-lg border bg-popover py-2 pr-2 pl-3 text-sm text-popover-foreground shadow-sm"
    >
      <GitMerge class="size-4 text-merged" />
      Merged as <span class="font-mono text-xs">{{ merged }}</span>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss" @click="merged = ''"><X /></Button>
    </div>
  </div>
</template>
