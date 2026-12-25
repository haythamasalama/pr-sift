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
import { explain, loadMergeContext, merge, type MergeContext } from '../review/actions'
import { pollMergeState, type MergeState } from '../review/mergeState'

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
  const error = shallowRef('')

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

  const plan = computed(() => {
    const ctx = context.value
    if (!ctx) return null
    const s = settings.value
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
  })

  // `ready` is GitHub's own answer, or its merge box turning green first; with the bypass box ticked, a pull request
  // held only by its branch rules merges too.
  const ready = computed(() => {
    if (!context.value) return false
    const readiness = mergeReadiness(context.value.mergeableState)
    if (readiness === 'conflicts' || readiness === 'draft') return false
    return githubReady.value || !UNMERGEABLE.includes(readiness)
  })
  const canBypass = computed(() => mergeReadiness(context.value?.mergeableState) === 'blocked' && context.value?.canBypass === true)
  const bypass = shallowRef(false)
  const mergeable = computed(() => ready.value || (canBypass.value && bypass.value))

  async function load() {
    loading.value = true
    error.value = ''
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
    error.value = ''
    try {
      return await merge(pr, { method: next.method, sha: ctx.headSha, title: next.title.trim(), message: next.message })
    } catch (e) {
      error.value = explain(e, 'merge')
      return null
    } finally {
      busy.value = false
    }
  }

  return { context, plan, settings, ready, canBypass, bypass, mergeable, loading, busy, error, load, submit }
}
