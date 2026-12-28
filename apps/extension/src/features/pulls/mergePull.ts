import { MERGE_ACTIONS, mergeReadiness, type PullItem } from '@pr-sift/core'
import { getSettings } from '../../lib/settings'
import { planMerge } from '../quick-merge/useQuickMerge'
import { loadMergeContext, merge } from '../review/actions'
import { GhError } from '../review/github'

const BLOCKED: Partial<Record<ReturnType<typeof mergeReadiness>, string>> = {
  conflicts: 'It has conflicts now.',
  blocked: 'GitHub’s rules don’t allow this merge yet.',
  behind: 'Its branch is behind and has to be updated first.',
  draft: 'It is a draft now.',
}
// Right after one merge GitHub needs a moment before the same base branch takes the next.
const BASE_MOVED = /base branch was modified/i
const WAITS = [1500, 4000]

/** Merges a pull request with its usual commit message, after asking GitHub again whether it still can. */
export async function mergePull(pull: PullItem): Promise<string> {
  const pr = { owner: pull.owner, repo: pull.repo, number: pull.number }
  const [settings, context] = await Promise.all([getSettings(), loadMergeContext(pr)])
  if (context.headSha !== pull.headSha) throw new Error('New commits were pushed. Refresh the list and look at them first.')
  const blocked = BLOCKED[mergeReadiness(context.mergeableState)]
  if (blocked) throw new Error(blocked)
  const plan = planMerge(pr, context, settings)
  // The dialog names one method for all of them, so a repository that doesn't allow it is not merged another way.
  if (plan.method !== settings.mergeMethod) throw new Error(`This repository doesn’t allow “${MERGE_ACTIONS[settings.mergeMethod]}”.`)
  const request = { method: plan.method, sha: context.headSha, title: plan.title.trim(), message: plan.message }
  for (let attempt = 0; ; attempt++) {
    try {
      return await merge(pr, request)
    } catch (e) {
      const wait = WAITS[attempt]
      if (!wait || !(e instanceof GhError) || !BASE_MOVED.test(e.message)) throw e
      await new Promise((resolve) => window.setTimeout(resolve, wait))
    }
  }
}
