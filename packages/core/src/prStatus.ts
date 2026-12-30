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
  'resolve-conflicts' | 'update-branch' | 'view-checks' | 'ready-for-review' | 'delete-branch' | 'reopen' | 'disable-auto-merge'

export type StatusKind =
  | 'checking'
  | 'conflicts'
  | 'behind'
  | 'changes-requested'
  | 'checks-failing'
  | 'checks-running'
  | 'needs-approval'
  | 'blocked'
  | 'ready'
  | 'draft'
  | 'merged'
  | 'closed'

export interface StatusChip {
  kind: StatusKind
  tone: StatusTone
  label: string
}

/** What a notice is about, so it can carry its own icon. */
export type NoticeKind = StatusKind | 'archived' | 'auto-merge'

export interface StatusBar {
  kind: NoticeKind
  tone: StatusTone
  title: string
  detail?: string
  action?: StatusAction
}

export interface PrStatus {
  /** 'checking' while GitHub is still working out the merge state; shown as a skeleton. */
  chip: StatusChip | null
  bar: StatusBar | null
  /** A short reason when GitHub would refuse the merge, else ''. */
  mergeBlocked: string
  /** The repository is archived, so nothing can be reviewed, merged or changed. */
  readOnly?: boolean
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function checksChip(checks: ChecksSummary): StatusChip | null {
  if (checks.failing.length) return { kind: 'checks-failing', tone: 'danger', label: `${plural(checks.failing.length, 'check')} failing` }
  if (checks.pending) return { kind: 'checks-running', tone: 'attention', label: 'Checks running' }
  return null
}

export function prStatus(input: StatusInput): PrStatus {
  const status = statusOf(input)
  return input.archived ? { ...status, readOnly: true } : status
}

function statusOf(input: StatusInput): PrStatus {
  const base = input.base ?? 'the base branch'
  const readOnly = input.archived ? 'This repository is archived' : ''

  if (input.state === 'merged') {
    return {
      chip: null,
      bar: {
        kind: 'merged',
        tone: 'merged',
        title: `Merged into ${base}${input.merged?.by ? ` by ${input.merged.by}` : ''}.`,
        action: input.headDeletable && input.canPush !== false && !readOnly ? 'delete-branch' : undefined,
      },
      mergeBlocked: 'Already merged',
    }
  }
  if (input.state === 'closed') {
    return {
      chip: null,
      bar: {
        kind: 'closed',
        tone: 'danger',
        title: 'Closed without merging.',
        detail: readOnly || undefined,
        action: !readOnly && (input.isAuthor || input.canPush) ? 'reopen' : undefined,
      },
      mergeBlocked: 'Closed',
    }
  }
  if (readOnly) {
    return {
      chip: null,
      bar: { kind: 'archived', tone: 'muted', title: `${readOnly}.`, detail: 'Nothing can be merged or changed here.' },
      mergeBlocked: readOnly,
    }
  }
  if (input.state === 'draft' || input.mergeableState === 'draft') {
    return {
      chip: input.checks ? checksChip(input.checks) : null,
      bar: {
        kind: 'draft',
        tone: 'attention',
        title: 'This pull request is still a draft.',
        detail: 'It can merge once it is ready for review.',
        action: input.isAuthor || input.canPush ? 'ready-for-review' : undefined,
      },
      mergeBlocked: 'Still a draft',
    }
  }

  const noPush = input.canPush === false ? "You can't merge in this repository" : ''
  const autoBar: StatusBar | null = input.autoMerge
    ? {
        kind: 'auto-merge',
        tone: 'success',
        title: `Auto-merge is on (${input.autoMerge.method}).`,
        detail: `It merges by itself once ${base} allows it${input.autoMerge.by ? `, set by ${input.autoMerge.by}` : ''}.`,
        action: input.canPush || input.isAuthor ? 'disable-auto-merge' : undefined,
      }
    : null

  switch (input.mergeableState) {
    case 'dirty':
      return {
        chip: { kind: 'conflicts', tone: 'danger', label: 'Conflicts' },
        bar: {
          kind: 'conflicts',
          tone: 'danger',
          title: `This branch has conflicts with ${base}.`,
          detail: 'Resolve them before it can merge.',
          action: 'resolve-conflicts',
        },
        mergeBlocked: 'Has merge conflicts',
      }
    case 'behind':
      return {
        chip: { kind: 'behind', tone: 'attention', label: `Behind ${base}` },
        bar: {
          kind: 'behind',
          tone: 'attention',
          title: `This branch is out of date with ${base}.`,
          detail: `${base} must be merged in before it can merge.`,
          action: input.canPush !== false || input.isAuthor ? 'update-branch' : undefined,
        },
        mergeBlocked: 'Update the branch from its base first',
      }
    case 'blocked': {
      const checks = input.checks ? checksChip(input.checks) : null
      if (checks?.kind === 'checks-failing')
        return {
          chip: checks,
          bar: {
            kind: 'checks-failing',
            tone: 'danger',
            title: `${plural(input.checks!.failing.length, 'check')} failed.`,
            detail: input.checks!.failing.slice(0, 3).join(', '),
            action: 'view-checks',
          },
          mergeBlocked: 'Required checks are failing',
        }
      if (input.changesRequested)
        return {
          chip: { kind: 'changes-requested', tone: 'danger', label: 'Changes requested' },
          bar: autoBar,
          mergeBlocked: 'Changes were requested',
        }
      if (checks) return { chip: checks, bar: autoBar, mergeBlocked: 'Waiting for required checks' }
      if (!input.approvals)
        return {
          chip: { kind: 'needs-approval', tone: 'attention', label: 'Needs approval' },
          bar: autoBar,
          mergeBlocked: 'Needs an approval first',
        }
      return {
        chip: { kind: 'blocked', tone: 'attention', label: 'Blocked' },
        bar: autoBar ?? {
          kind: 'blocked',
          tone: 'attention',
          title: `A rule on ${base} blocks the merge.`,
          detail: 'For example more approvals, resolved conversations or signed commits.',
        },
        mergeBlocked: `A rule on ${base} blocks the merge`,
      }
    }
    case 'unstable': {
      const checks = input.checks ? checksChip(input.checks) : null
      const failing = checks?.kind === 'checks-failing'
      return {
        chip: checks ?? { kind: 'checks-failing', tone: 'danger', label: 'Checks not passing' },
        bar:
          autoBar ??
          (failing
            ? {
                kind: 'checks-failing',
                tone: 'danger',
                title: `${plural(input.checks!.failing.length, 'check')} failed.`,
                detail: input.checks!.failing.slice(0, 3).join(', '),
                action: 'view-checks',
              }
            : null),
        mergeBlocked: noPush,
      }
    }
    case 'clean':
    case 'has_hooks':
      return { chip: { kind: 'ready', tone: 'success', label: 'Ready to merge' }, bar: autoBar, mergeBlocked: noPush }
    default:
      return { chip: { kind: 'checking', tone: 'muted', label: 'Checking' }, bar: autoBar, mergeBlocked: '' }
  }
}
