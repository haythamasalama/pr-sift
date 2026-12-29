// The pull request list: what a row knows, where it stands, and how a list is filtered and grouped.

export type CheckState = 'SUCCESS' | 'FAILURE' | 'ERROR' | 'PENDING' | 'EXPECTED'
export type ReviewDecision = 'APPROVED' | 'CHANGES_REQUESTED' | 'REVIEW_REQUIRED' | null

export interface PullLabel {
  name: string
  color: string
}

/** The slow half of a pull request: GitHub works these out per pull request, so they arrive after the rest. */
export interface PullState {
  checks?: CheckState
  mergeable?: 'MERGEABLE' | 'CONFLICTING' | 'UNKNOWN'
  mergeState?: string
}

export interface PullItem {
  owner: string
  repo: string
  number: number
  title: string
  url: string
  draft: boolean
  updatedAt: string
  author?: { login: string; avatarUrl?: string }
  branch: string
  base: string
  headSha: string
  decision: ReviewDecision
  labels: PullLabel[]
  comments: number
  additions: number
  deletions: number
  /** Your latest review on it, such as APPROVED. */
  myReview?: string
  /** You, or a team of yours, were asked to review it. */
  waiting: boolean
  /** You just reviewed it from the list, so it keeps its place there instead of moving from under the pointer. */
  held?: boolean
  /** You can push to the repository, so GitHub may let you merge. */
  canPush: boolean
  /** You can add and remove its labels, which GitHub allows from the triage role up. */
  canLabel?: boolean
  /** The branch lives in this repository, not in a fork. */
  sameRepo: boolean
  /** Missing until the checks and the merge state arrive. */
  state?: PullState
}

/** `repo` is one repository's list; `all` mixes repositories. */
export type PullScope = 'repo' | 'all'
export type PullGrouping = 'none' | 'owner' | 'repo' | 'author' | 'status'
export type PullTone = 'success' | 'attention' | 'danger' | 'info' | 'neutral'
export type PullStatus = 'review' | 'approved' | 'work' | 'draft'
export type PullShow = 'all' | 'review' | 'mine' | 'drafts'

export const PULL_STATUSES: readonly { key: PullStatus; name: string; tone: PullTone }[] = [
  { key: 'review', name: 'Needs review', tone: 'attention' },
  { key: 'approved', name: 'Approved', tone: 'success' },
  { key: 'work', name: 'Needs work', tone: 'danger' },
  { key: 'draft', name: 'Draft', tone: 'neutral' },
]

const sameLogin = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase()
export const isMine = (pull: PullItem, me?: string) => sameLogin(pull.author?.login, me)

const checksFailed = (pull: PullItem) => pull.state?.checks === 'FAILURE' || pull.state?.checks === 'ERROR'
const conflicts = (pull: PullItem) => pull.state?.mergeable === 'CONFLICTING'

/**
 * Where a pull request stands, for Group by Status. The first that fits wins: a draft is a draft whatever its reviews say,
 * and one that is approved but conflicts or fails its checks needs work. A repository that requires no reviews has no
 * decision, so there your own approval counts.
 */
export function pullStatus(pull: PullItem): PullStatus {
  if (pull.draft) return 'draft'
  if (pull.decision === 'CHANGES_REQUESTED' || conflicts(pull) || checksFailed(pull)) return 'work'
  if (pull.decision === 'APPROVED' || (!pull.decision && pull.myReview === 'APPROVED')) return 'approved'
  return 'review'
}

export interface PullGroup {
  key: string
  name: string
  items: PullItem[]
  tone?: PullTone
}

/** Biggest group first, then A to Z. Status groups keep a fixed order instead. Inside a group the list keeps its order. */
export function groupPulls(list: PullItem[], how: PullGrouping): PullGroup[] {
  if (how === 'none') return [{ key: '', name: '', items: list }]
  if (how === 'status')
    return PULL_STATUSES.map(({ key, name, tone }) => ({ key, name, tone, items: list.filter((p) => pullStatus(p) === key) })).filter(
      (group) => group.items.length,
    )
  const groups = new Map<string, PullGroup>()
  for (const pull of list) {
    const name = how === 'owner' ? pull.owner : how === 'repo' ? `${pull.owner}/${pull.repo}` : (pull.author?.login ?? 'ghost')
    const key = name.toLowerCase()
    const group = groups.get(key)
    if (group) group.items.push(pull)
    else groups.set(key, { key, name, items: [pull] })
  }
  return [...groups.values()].sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name))
}

/** Inside one kind any choice matches; across kinds all must match. */
export type PullFilterKind = 'author' | 'label' | 'review' | 'checks'
export type PullFilters = Record<PullFilterKind, string[]>

export const NO_PULL_FILTERS: PullFilters = { author: [], label: [], review: [], checks: [] }

export const REVIEW_CHOICES = [
  { value: 'needs', label: 'Needs review' },
  { value: 'approved', label: 'Approved' },
  { value: 'changes', label: 'Changes asked' },
  { value: 'draft', label: 'Draft' },
  { value: 'conflicts', label: 'Conflicts' },
] as const

export const CHECK_CHOICES = [
  { value: 'passed', label: 'Passed' },
  { value: 'failed', label: 'Failed' },
  { value: 'running', label: 'Running' },
  { value: 'none', label: 'No checks' },
] as const

function reviewChoice(pull: PullItem): string {
  if (pull.draft) return 'draft'
  if (pull.decision === 'CHANGES_REQUESTED') return 'changes'
  if (pull.decision === 'APPROVED' || (!pull.decision && pull.myReview === 'APPROVED')) return 'approved'
  return 'needs'
}

function checkChoice(pull: PullItem): string {
  const checks = pull.state?.checks
  if (checks === 'SUCCESS') return 'passed'
  if (checksFailed(pull)) return 'failed'
  return checks ? 'running' : 'none'
}

const SHOW: Record<PullShow, (pull: PullItem, me?: string) => boolean> = {
  all: () => true,
  review: (pull) => reviewChoice(pull) === 'needs',
  mine: isMine,
  drafts: (pull) => pull.draft,
}

export const showsPull = (pull: PullItem, show: PullShow, me?: string) => SHOW[show](pull, me)

export const pullFilterCount = (filters: PullFilters) => Object.values(filters).reduce((sum, list) => sum + list.length, 0)

export interface PullQuery {
  text: string
  show: PullShow
  filters: PullFilters
  me?: string
}

export function filterPulls(pulls: PullItem[], { text, show, filters, me }: PullQuery): PullItem[] {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const picked = (kind: PullFilterKind, matches: (value: string) => boolean) => !filters[kind].length || filters[kind].some(matches)
  return pulls.filter((pull) => {
    if (!showsPull(pull, show, me)) return false
    if (!picked('author', (login) => sameLogin(login, pull.author?.login))) return false
    if (!picked('label', (name) => pull.labels.some((label) => label.name === name))) return false
    if (!picked('review', (value) => (value === 'conflicts' ? conflicts(pull) : value === reviewChoice(pull)))) return false
    if (!picked('checks', (value) => value === checkChoice(pull))) return false
    if (!words.length) return true
    const labels = pull.labels.map((label) => label.name).join(' ')
    const haystack =
      `${pull.title} ${pull.branch} ${pull.author?.login ?? ''} ${pull.owner}/${pull.repo} #${pull.number} ${labels}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}

/** The authors and labels a list carries, most used first, for the filter menus. */
export function pullFilterChoices(pulls: PullItem[]) {
  const authors = new Map<string, { login: string; avatarUrl?: string; count: number }>()
  const labels = new Map<string, PullLabel & { count: number }>()
  for (const { author, labels: own } of pulls) {
    if (author) authors.set(author.login, { ...author, count: (authors.get(author.login)?.count ?? 0) + 1 })
    for (const label of own) labels.set(label.name, { ...label, count: (labels.get(label.name)?.count ?? 0) + 1 })
  }
  const byCount = <T extends { count: number }>(list: Iterable<T>) => [...list].sort((a, b) => b.count - a.count)
  return { authors: byCount(authors.values()), labels: byCount(labels.values()) }
}

/** The headings of a list: what waits for you first. */
export function pullSections(pulls: PullItem[], scope: PullScope): { title: string; pulls: PullItem[] }[] {
  const waits = (pull: PullItem) => pull.waiting || !!pull.held
  const waiting = pulls.filter(waits)
  const rest = pulls.filter((pull) => !waits(pull))
  const [first, other] =
    scope === 'all' ? ['Waiting for your review', 'Yours'] : ['Waiting for you', waiting.length ? 'Other open' : 'Open']
  return [
    { title: first!, pulls: waiting },
    { title: other!, pulls: rest },
  ].filter((section) => section.pulls.length)
}

export interface PullPill {
  text: string
  tone: PullTone
  hint: string
}

/** What the review needs next. On your own pull request it says what it needs from you. `ciShown` leaves failed checks to the CI column. */
export function reviewPill(pull: PullItem, me?: string, ciShown = false): PullPill {
  if (pull.draft) return { text: 'Draft', tone: 'neutral', hint: 'The author has not marked it ready for review yet' }
  if (pull.decision === 'CHANGES_REQUESTED')
    return { text: 'Changes asked', tone: 'danger', hint: 'A reviewer asked for changes before it can merge' }
  if (isMine(pull, me)) {
    if (checksFailed(pull) && !ciShown) return { text: 'Checks failed', tone: 'attention', hint: 'Some checks failed' }
    if (conflicts(pull)) return { text: 'Conflicts', tone: 'attention', hint: 'It conflicts with the base branch' }
  } else if (pull.waiting) return { text: 'Your review', tone: 'info', hint: 'You were asked to review it' }
  if (reviewChoice(pull) === 'approved') return { text: 'Approved', tone: 'success', hint: 'A reviewer approved it' }
  if (isMine(pull, me)) return { text: 'Waiting for review', tone: 'neutral', hint: 'Nobody has approved it yet' }
  return { text: 'Needs review', tone: 'attention', hint: 'Nobody has approved it yet' }
}

export interface PullFilterPick {
  kind: PullFilterKind
  value: string
}

/** What clicking the pill filters by. The failed checks and the conflicts it can name have filters of their own. */
export function reviewPick(pull: PullItem, me?: string, ciShown = false): PullFilterPick {
  if (!pull.draft && pull.decision !== 'CHANGES_REQUESTED' && isMine(pull, me)) {
    if (checksFailed(pull) && !ciShown) return { kind: 'checks', value: 'failed' }
    if (conflicts(pull)) return { kind: 'review', value: 'conflicts' }
  }
  return { kind: 'review', value: reviewChoice(pull) }
}

export const checksPick = (pull: PullItem): PullFilterPick => ({ kind: 'checks', value: checkChoice(pull) })

const isPicked = (filters: PullFilters, { kind, value }: PullFilterPick) => filters[kind].length === 1 && filters[kind][0] === value

/** Clicking a value on a row shows only that one of its kind, and clicking it again shows everything. */
export const pickPullFilter = (filters: PullFilters, pick: PullFilterPick): PullFilters => ({
  ...filters,
  [pick.kind]: isPicked(filters, pick) ? [] : [pick.value],
})

export function checksPill(pull: PullItem): PullPill | null {
  const choice = checkChoice(pull)
  if (choice === 'passed') return { text: 'Passed', tone: 'success', hint: 'CI checks passed' }
  if (choice === 'failed') return { text: 'Failed', tone: 'danger', hint: 'CI checks failed' }
  if (choice === 'running') return { text: 'Running', tone: 'attention', hint: 'CI checks are running' }
  return null
}

// Unstable means only checks that are not required are failing, which GitHub still merges.
const MERGES_NOW = new Set(['CLEAN', 'HAS_HOOKS', 'UNSTABLE'])

export const canMergeNow = (pull: PullItem) => !pull.draft && pull.canPush && MERGES_NOW.has(pull.state?.mergeState ?? '')

/** GitHub lets you close your own pull requests, and anyone's where you can push. */
export const canClosePull = (pull: PullItem, me?: string) => pull.canPush || isMine(pull, me)

/** A draft, your own, and one you already approved have nothing for you to approve. */
export const canApprovePull = (pull: PullItem, me?: string) =>
  !pull.draft && !isMine(pull, me) && (pull.waiting || pull.myReview !== 'APPROVED')

/** Whether ticking a row leads anywhere. Merging needs push access, which already covers closing. */
export const canActOnPull = (pull: PullItem, me?: string) => canClosePull(pull, me) || canApprovePull(pull, me)

/** Puts a label on a row, or takes it off, before GitHub's next answer. */
export function withLabel(pull: PullItem, label: PullLabel, on: boolean): PullItem {
  const others = pull.labels.filter((l) => l.name !== label.name)
  return { ...pull, labels: on ? [...others, label] : others }
}

/** Puts your review on a row right away, before GitHub's next answer. */
export function withMyReview(pull: PullItem, review: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED'): PullItem {
  if (review === 'COMMENTED') return pull
  // One approval may not be enough for the repository's rules, so an open "review required" waits for GitHub to say.
  const decision = review === 'CHANGES_REQUESTED' ? review : pull.decision
  return { ...pull, myReview: review, waiting: false, held: pull.waiting || pull.held, decision }
}
