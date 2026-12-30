import { computed, onBeforeUnmount, shallowRef, watch, type Ref } from 'vue'
import {
  chooseMergeMethod,
  coAuthorChoices,
  defaultMergeMessage,
  mergeCommitMessage,
  mergeReadiness,
  type MergeReadiness,
} from '@pr-sift/core'
import { DEFAULTS, getSettings, onSettingsChange } from '../../lib/settings'
import type { PrRef, Settings } from '../../lib/types'
import { loadMergeContext, merge, type MergeContext } from '../review/actions'
import { explain, type ActionProblem } from '../review/problem'
import { pollMergeState, type MergeState } from '../review/mergeState'

/** The merge a pull request gets with these settings: the method, the commit's words and who stays in it. */
export function planMerge(pr: PrRef, ctx: MergeContext, s: Settings) {
  const method = chooseMergeMethod(s.mergeMethod, ctx.allowed)
  const { title, body } = defaultMergeMessage(method, pr.number, ctx)
  const choices = coAuthorChoices(ctx.commits, ctx.author, {
    leaveOut: s.leaveOutCoAuthors,
    removed: s.removedCoAuthors,
    kept: s.keptCoAuthors,
  })
  return {
    method,
    title,
    message: mergeCommitMessage(method, body, choices),
    leftOut: method === 'squash' ? choices.filter((c) => !c.keep).map((c) => c.person) : [],
    kept: choices.filter((c) => method !== 'squash' || c.keep).map((c) => c.person),
    withoutAi: method === 'squash' && s.leaveOutCoAuthors,
  }
}

const UNMERGEABLE: MergeReadiness[] = ['conflicts', 'blocked', 'behind', 'draft']

// GitHub re-renders the pull request page often and the button mounts again each time, so the last context per pull
// request is kept to show the button at once while a fresh one loads.
const recent = new Map<string, MergeContext>()
const keyOf = (pr: PrRef) => `${pr.owner}/${pr.repo}#${pr.number}`

// `githubReady` is whether GitHub's own merge button is enabled right now. GitHub updates its page live, so when its
// button turns green PR Sift's follows at once instead of waiting for the API to catch up.
export function useQuickMerge(pr: PrRef, githubReady: Ref<boolean> = shallowRef(false)) {
  const context = shallowRef<MergeContext | null>(recent.get(keyOf(pr)) ?? null)
  const settings = shallowRef<Settings>(DEFAULTS)
  const loading = shallowRef(false)
  const busy = shallowRef(false)
  const error = shallowRef<ActionProblem | null>(null)

  const stop = onSettingsChange((next) => (settings.value = next))

  const apply = (state: MergeState) => {
    const ctx = context.value
    if (!ctx || (ctx.mergeableState === state.mergeableState && ctx.headSha === state.headSha)) return
    context.value = { ...ctx, mergeableState: state.mergeableState, headSha: state.headSha }
    recent.set(keyOf(pr), context.value)
  }
  const poll = pollMergeState(pr, () => mergeReadiness(context.value?.mergeableState), apply)

  // A green button on GitHub's side means something changed (a check passed, an approval, a new push), so the head
  // commit and state are asked for again before a merge uses them.
  watch(githubReady, (ready, was) => {
    if (ready && !was && context.value) void poll.now()
  })

  const RETRIES = [3000, 10_000, 30_000]
  let retries = 0
  let retryTimer = 0

  onBeforeUnmount(() => {
    stop()
    poll.stop()
    window.clearTimeout(retryTimer)
  })

  const plan = computed(() => (context.value ? planMerge(pr, context.value, settings.value) : null))

  const mergeable = computed(() => {
    if (!context.value) return false
    const readiness = mergeReadiness(context.value.mergeableState)
    if (readiness === 'conflicts' || readiness === 'draft') return false
    return githubReady.value || !UNMERGEABLE.includes(readiness)
  })

  async function load() {
    loading.value = true
    error.value = null
    try {
      settings.value = await getSettings()
      context.value = await loadMergeContext(pr)
      recent.set(keyOf(pr), context.value)
      poll.kick()
    } catch (e) {
      error.value = explain(e, 'merge')
      // A first load that fails would leave the button disabled for good, so it tries again a few times.
      if (!context.value && retries < RETRIES.length) retryTimer = window.setTimeout(() => void load(), RETRIES[retries++])
    } finally {
      loading.value = false
    }
  }

  async function submit(): Promise<string | null> {
    const ctx = context.value
    const next = plan.value
    if (!ctx || !next || busy.value) return null
    busy.value = true
    error.value = null
    try {
      return await merge(pr, { method: next.method, sha: ctx.headSha, title: next.title.trim(), message: next.message })
    } catch (e) {
      error.value = explain(e, 'merge')
      return null
    } finally {
      busy.value = false
    }
  }

  return { context, plan, settings, mergeable, loading, busy, error, load, submit }
}
