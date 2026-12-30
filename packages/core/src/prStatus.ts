import type { ReviewDecision } from './pulls'
import type { PrState } from './types'

export interface ChecksSummary {
  total: number
  /** Names of the checks that failed, errored, timed out, were cancelled or wait for an action. */
  failing: string[]
  pending: number
}

interface CheckRun {
  name: string
  status: string
  conclusion: string | null
}

interface CommitStatus {
  context: string
  state: string
}

const FAILED_RUN = ['failure', 'timed_out', 'cancelled', 'action_required', 'startup_failure', 'stale']

/** Sums up GitHub's check runs and the older commit statuses, keeping only the latest status per context. */
export function summarizeChecks(runs: CheckRun[], statuses: CommitStatus[]): ChecksSummary {
  const failing: string[] = []
  let pending = 0
  for (const run of runs) {
    if (run.status !== 'completed') pending++
    else if (run.conclusion && FAILED_RUN.includes(run.conclusion)) failing.push(run.name)
  }
  const latest = new Map<string, string>()
  for (const s of statuses) if (!latest.has(s.context)) latest.set(s.context, s.state)
  for (const [context, state] of latest) {
    if (state === 'pending') pending++
    else if (state === 'failure' || state === 'error') failing.push(context)
  }
  return { total: runs.length + latest.size, failing, pending }
}

export interface StatusInput {
  state?: PrState
  /** GitHub's mergeable_state: clean, has_hooks, unstable, blocked, behind, dirty, draft or unknown. */
  mergeableState?: string
  checks?: ChecksSummary | null
  approvals: number
  changesRequested: number
  /** What the branch rules say about the reviews: null when no rule asks for one, undefined when GitHub didn't say. */
  decision?: ReviewDecision
  /** You were asked for a review and haven't given one since. */
  yourReview?: boolean
  /** How many people and teams were asked for a review and haven't given one yet. */
  waitingFor?: number
  /** Its turn in the merge queue, from 1. */
  queue?: { position?: number } | null
  base?: string
  autoMerge?: { method: string; by?: string } | null
  merged?: { by?: string; at?: string }
  closedAt?: string
  archived?: boolean
  /** Whether you can push to the base repository; undefined when GitHub didn't say. */
  canPush?: boolean
  isAuthor?: boolean
  /** The source branch still exists in the same repository, so it can be deleted. */
  headDeletable?: boolean
}

export type StatusTone = 'danger' | 'attention' | 'success' | 'muted' | 'merged'

export type StatusAction =
  | 'see-comments'
  | 'resolve-conflicts'
  | 'update-branch'
  | 'view-checks'
  | 'ready-for-review'
  | 'delete-branch'
  | 'reopen'
  | 'disable-auto-merge'
  | 'close'

export type StatusKind =
  | 'checking'
  | 'needs-your-review'
  | 'needs-review'
  | 'needs-approval'
  | 'changes-requested'
  | 'approved'
  | 'ready'
  | 'checks-running'
  | 'checks-failing'
  | 'conflicts'
  | 'behind'
  | 'blocked'
  | 'auto-merge'
  | 'queued'
  | 'draft'
  | 'open'
  | 'merged'
  | 'closed'
  | 'archived'

/** One thing that is true of a pull request, in two or three words, with what settles it. */
export interface StatusPill {
  kind: StatusKind
  tone: StatusTone
  label: string
  /** The whole sentence, for whoever points at it. */
  hint: string
  action?: StatusAction
}

export interface PrStatus {
  /** The one that most stands in the way comes first, and a draft before all. Usually one, and never a repeated fact. */
  pills: StatusPill[]
  /** A short reason when GitHub would refuse the merge, else ''. */
  mergeBlocked: string
  /** The repository is archived, so nothing can be reviewed, merged or changed. */
  readOnly?: boolean
  /** You can close it without merging: it is yours, or you can push. */
  canClose?: boolean
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const present = (pills: (StatusPill | null)[]) => pills.filter((pill) => pill !== null)

/** What GitHub says without being asked for more: only whether it is open. */
export function statePill(state: PrState): StatusPill {
  if (state === 'merged') return { kind: 'merged', tone: 'merged', label: 'Merged', hint: 'Merged.' }
  if (state === 'closed') return { kind: 'closed', tone: 'danger', label: 'Closed', hint: 'Closed without merging.' }
  if (state === 'draft') return { kind: 'draft', tone: 'attention', label: 'Draft', hint: 'It can merge once it is ready for review.' }
  return { kind: 'open', tone: 'success', label: 'Open', hint: 'Open.' }
}

function checksPill(checks: ChecksSummary | null | undefined): StatusPill | null {
  if (checks?.failing.length) {
    const names = checks.failing.slice(0, 3).join(', ')
    const more = checks.failing.length - 3
    return {
      kind: 'checks-failing',
      tone: 'danger',
      label: `${plural(checks.failing.length, 'check')} failing`,
      hint: `Failed: ${names}${more > 0 ? ` and ${more} more` : ''}.`,
      action: 'view-checks',
    }
  }
  if (checks?.pending)
    return {
      kind: 'checks-running',
      tone: 'attention',
      label: 'Checks running',
      hint: `${checks.pending} of ${plural(checks.total, 'check')} still running.`,
    }
  return null
}

/** What the reviewers said, or who still has to say something. Null when nobody was asked and no rule needs it. */
function reviewPill(input: StatusInput): StatusPill | null {
  const base = input.base ?? 'the base branch'
  if (input.changesRequested || input.decision === 'CHANGES_REQUESTED')
    return {
      kind: 'changes-requested',
      tone: 'danger',
      label: 'Changes requested',
      hint: `${input.changesRequested > 1 ? `${input.changesRequested} reviewers` : 'A reviewer'} asked for changes before it merges.`,
      action: 'see-comments',
    }
  if (input.yourReview && !input.isAuthor)
    return { kind: 'needs-your-review', tone: 'attention', label: 'Needs your review', hint: 'You were asked to review it.' }
  if (input.decision === 'REVIEW_REQUIRED')
    return {
      kind: 'needs-approval',
      tone: 'attention',
      label: 'Needs approval',
      hint: input.approvals
        ? `${plural(input.approvals, 'approval')} so far, and ${base} needs more before it merges.`
        : `${base} needs an approval before it merges.`,
    }
  if (input.approvals || input.decision === 'APPROVED')
    return {
      kind: 'approved',
      tone: 'success',
      label: 'Approved',
      hint: input.approvals > 1 ? `${input.approvals} reviewers approved it.` : 'A reviewer approved it.',
    }
  if (input.waitingFor)
    return { kind: 'needs-review', tone: 'attention', label: 'Needs review', hint: 'Reviewers were asked, and nobody has approved it yet.' }
  return null
}

function draftPill(input: StatusInput): StatusPill {
  return { ...statePill('draft'), action: input.isAuthor || input.canPush ? 'ready-for-review' : undefined }
}

function autoMergePill(input: StatusInput): StatusPill | null {
  if (!input.autoMerge) return null
  const { method, by } = input.autoMerge
  return {
    kind: 'auto-merge',
    tone: 'success',
    label: 'Auto-merge on',
    hint: `It merges by itself (${method}) once ${input.base ?? 'the base branch'} allows it${by ? `, set by ${by}` : ''}.`,
    action: input.canPush || input.isAuthor ? 'disable-auto-merge' : undefined,
  }
}

function conflictsPill(input: StatusInput): StatusPill {
  return {
    kind: 'conflicts',
    tone: 'danger',
    label: 'Merge conflicts',
    hint: `It has conflicts with ${input.base ?? 'the base branch'}. Resolve them before it merges.`,
    action: 'resolve-conflicts',
  }
}

const URGENCY: Record<StatusTone, number> = { danger: 1, attention: 2, success: 3, merged: 3, muted: 4 }
const urgency = (pill: StatusPill) => (pill.kind === 'draft' ? 0 : URGENCY[pill.tone])

export function prStatus(input: StatusInput): PrStatus {
  const { pills, mergeBlocked } = statusOf(input)
  const ended = input.state === 'merged' || input.state === 'closed'
  return {
    pills: pills.sort((a, b) => urgency(a) - urgency(b)),
    mergeBlocked,
    readOnly: !!input.archived,
    canClose: !ended && !input.archived && !!(input.isAuthor || input.canPush),
  }
}

function statusOf(input: StatusInput): Pick<PrStatus, 'pills' | 'mergeBlocked'> {
  const base = input.base ?? 'the base branch'
  const readOnly = input.archived ? 'This repository is archived' : ''

  if (input.state === 'merged') {
    const by = input.merged?.by ? ` by ${input.merged.by}` : ''
    const canDelete = input.headDeletable && input.canPush !== false && !readOnly
    return {
      pills: [{ ...statePill('merged'), hint: `Merged into ${base}${by}.`, action: canDelete ? 'delete-branch' : undefined }],
      mergeBlocked: 'Already merged',
    }
  }
  if (input.state === 'closed') {
    const closed = statePill('closed')
    const canReopen = !readOnly && (input.isAuthor || input.canPush)
    return {
      pills: [{ ...closed, hint: readOnly ? `${closed.hint} ${readOnly}.` : closed.hint, action: canReopen ? 'reopen' : undefined }],
      mergeBlocked: 'Closed',
    }
  }
  if (readOnly) {
    return {
      pills: [{ kind: 'archived', tone: 'muted', label: 'Archived', hint: `${readOnly}. Nothing can be merged or changed here.` }],
      mergeBlocked: readOnly,
    }
  }
  if (input.state === 'draft' || input.mergeableState === 'draft') {
    const conflicts = input.mergeableState === 'dirty' ? conflictsPill(input) : null
    return { pills: present([draftPill(input), conflicts, checksPill(input.checks)]), mergeBlocked: 'Still a draft' }
  }
  if (input.queue) {
    const { position } = input.queue
    return {
      pills: [
        {
          kind: 'queued',
          tone: 'success',
          label: 'In merge queue',
          hint: `${position ? `Number ${position} in the queue. ` : ''}It merges into ${base} when its turn comes.`,
        },
      ],
      mergeBlocked: 'Already in the merge queue',
    }
  }

  const noPush = input.canPush === false ? "You can't merge in this repository" : ''
  const review = reviewPill(input)
  const checks = checksPill(input.checks)
  const auto = autoMergePill(input)

  switch (input.mergeableState) {
    case 'dirty':
      return { pills: present([review, conflictsPill(input), checks, auto]), mergeBlocked: 'Has merge conflicts' }
    case 'behind': {
      const behind: StatusPill = {
        kind: 'behind',
        tone: 'attention',
        label: `Behind ${base}`,
        hint: `Its branch is out of date with ${base}, which must be merged in first.`,
        action: input.canPush !== false || input.isAuthor ? 'update-branch' : undefined,
      }
      return { pills: present([review, behind, checks, auto]), mergeBlocked: 'Update the branch from its base first' }
    }
    case 'blocked': {
      // Without a word from GitHub about the rules, a missing approval is the usual reason.
      const needsApproval = input.decision === 'REVIEW_REQUIRED' || (input.decision === undefined && !input.approvals)
      const reviewed = review ?? (needsApproval && !checks ? reviewPill({ ...input, decision: 'REVIEW_REQUIRED' }) : null)
      const mergeBlocked =
        checks?.kind === 'checks-failing'
          ? 'Required checks are failing'
          : reviewed?.kind === 'changes-requested'
            ? 'Changes were requested'
            : checks
              ? 'Waiting for required checks'
              : needsApproval
                ? 'Needs an approval first'
                : `A rule on ${base} blocks the merge`
      const rule: StatusPill | null =
        checks || needsApproval || reviewed?.kind === 'changes-requested'
          ? null
          : {
              kind: 'blocked',
              tone: 'attention',
              label: 'Blocked',
              hint: `A rule on ${base} blocks the merge, for example more approvals, resolved conversations or signed commits.`,
            }
      return { pills: present([reviewed, checks ?? rule, auto]), mergeBlocked }
    }
    case 'unstable': {
      const notPassing: StatusPill = {
        kind: 'checks-failing',
        tone: 'danger',
        label: 'Checks not passing',
        hint: 'Some checks did not pass. It can still merge.',
        action: 'view-checks',
      }
      return { pills: present([review, checks ?? notPassing, auto]), mergeBlocked: noPush }
    }
    case 'clean':
    case 'has_hooks': {
      const ready: StatusPill = {
        kind: 'ready',
        tone: 'success',
        label: 'Ready to merge',
        hint: `${review?.kind === 'approved' ? `${review.hint} ` : ''}Nothing stands in the way.`,
      }
      return { pills: present([!review || review.kind === 'approved' ? ready : review, auto]), mergeBlocked: noPush }
    }
    default:
      return {
        pills: present([{ kind: 'checking', tone: 'muted', label: 'Checking', hint: 'GitHub is still checking if it can merge.' }, auto]),
        mergeBlocked: '',
      }
  }
}
