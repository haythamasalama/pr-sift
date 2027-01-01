import { computed, shallowRef, triggerRef } from 'vue'
import { prKey, type PrRef } from '../../lib/types'
import { useReviewTabs } from './reviewTabs'
import { useSplit } from './useSplit'
import type { RepoRef } from '../code/source'
import { addressOf, baseAt, samePlace, sameRepo, tabKey, type Base, type CodeSpot, type View } from './views'

const ownerAndName = ({ owner, repo }: RepoRef): RepoRef => ({ owner, repo })

/** What PR Sift keeps in a history entry it adds. */
interface Entry {
  /** How many entries of PR Sift's lie between this one and GitHub's own page. */
  depth: number
  view: View
}

const STATE = 'prSift'

// The Navigation API names each history entry, which finds PR Sift's own even if GitHub rewrites the entry's state.
const entryKey = () => (window as { navigation?: { currentEntry?: { key?: string } | null } }).navigation?.currentEntry?.key ?? ''

function withoutOurs(state: unknown) {
  const { [STATE]: _ours, ...rest } = (state ?? {}) as Record<string, unknown>
  return Object.keys(rest).length ? rest : null
}

/**
 * Moves between the tabs without leaving GitHub's page. Each move is an entry in the browser's history with GitHub's own
 * address, so Back and Forward work, and a link can be copied or reloaded. GitHub's page stays where it was behind PR
 * Sift, and closing goes back to it.
 */
export function useNavigation() {
  const reviews = useReviewTabs()
  const base = shallowRef<Base | null>(null)
  const open = shallowRef(false)
  const view = shallowRef<View | null>(null)
  const split = useSplit(view, reviews.tabs, (to, how) => go(to, how))
  /** Where the Code tab is told to go. It moves by itself after that. */
  const spot = shallowRef<CodeSpot | null>(null)
  const ours = new Map<string, Entry>()
  let codeAt: CodeSpot | null = null
  /** The review the Code tab was opened from, until the person goes on to something else. */
  const codeFrom = shallowRef<PrRef | null>(null)
  /** Whose list was on screen last. Null is the list of all repositories. */
  const listed = shallowRef<RepoRef | null>(null)
  /** The person went beyond the repository PR Sift was opened on, so the open reviews of the others show too. */
  const beyond = shallowRef(false)
  let closing = false
  /** The address GitHub's own page stands on, behind PR Sift, and whether the entry on screen is one of PR Sift's. */
  let under = location.href
  let onOurs = false

  // An address PR Sift added that was reloaded, or opened from a link, is GitHub's own page now.
  if (history.state?.[STATE]) history.replaceState(withoutOurs(history.state), '')

  const here = (): Entry | null => (history.state?.[STATE] as Entry | undefined) ?? ours.get(entryKey()) ?? null
  const depth = () => here()?.depth ?? 0

  function write(next: View, replace: boolean) {
    const now = depth()
    // GitHub's own entry is never rewritten: closing has to find its page there.
    const over = replace && now > 0
    const entry: Entry = { depth: over ? now : now + 1, view: next }
    const path = addressOf(next)
    if (over) history.replaceState({ ...history.state, [STATE]: entry }, '', path)
    else history.pushState({ [STATE]: entry }, '', path)
    const key = entryKey()
    if (key) ours.set(key, entry)
    onOurs = true
  }

  function show(next: View) {
    if (next.kind === 'review') reviews.open(next.pr)
    if (next.kind === 'code') {
      codeAt = next.spot
      spot.value = next.spot
      // Going back to a place told before must move the tab too.
      triggerRef(spot)
    }
    if (next.kind === 'pulls') listed.value = next.repo
    if (next.kind === 'pulls' || (next.kind === 'review' && codeFrom.value && prKey(next.pr) !== prKey(codeFrom.value)))
      codeFrom.value = null
    if (!sameRepo(repoOf(next), base.value?.repo ?? null)) beyond.value = true
    view.value = next
  }

  const repoOf = (at: View) => (at.kind === 'pulls' ? at.repo : ownerAndName(at.kind === 'code' ? at.spot.page : at.pr))
  /** The list a review was opened from. One that was opened from a link has its repository's. */
  const listBehind = (pr: PrRef) => {
    const from = reviews.find(pr)?.from
    return from === undefined ? ownerAndName(pr) : from
  }

  /** Whose pull requests the tab leads to: the ones of the code on screen. A review goes back to the list it came from. */
  const pullsRepo = computed<RepoRef | null>(() => {
    const at = view.value
    if (!at) return base.value?.repo ?? null
    return at.kind === 'review' ? listBehind(at.pr) : repoOf(at)
  })
  /** Whose code the tab beside it leads to. The list of all repositories keeps the one that was opened last. */
  const codeRepo = computed<RepoRef | null>(() => {
    const at = view.value
    const own = at && at.kind !== 'code' ? repoOf(at) : null
    return own ?? (spot.value ? ownerAndName(spot.value.page) : (base.value?.repo ?? null))
  })
  const pullsView = computed<View>(() => ({ kind: 'pulls', repo: pullsRepo.value }))
  const toPulls = () => go(pullsView.value)

  /**
   * Where the arrow before the repository's name leads: to what the page on screen was opened from, and from a repository
   * out to all of them. Tabs side by side, and Previous and Next, are no step to take back. The browser's Back takes every one.
   */
  const back = computed<View | null>(() => {
    const at = view.value
    if (!at || (at.kind === 'pulls' && !at.repo)) return null
    if (at.kind === 'review') return pullsView.value
    if (at.kind === 'code' && codeFrom.value && reviews.find(codeFrom.value)) return { kind: 'review', pr: codeFrom.value }
    return { kind: 'pulls', repo: null }
  })
  function goBack() {
    if (back.value) go(back.value)
  }

  /** `replace` takes the place of the entry on screen, so Back skips it. */
  function go(next: View, { replace = false } = {}) {
    if (samePlace(next, view.value) && next.kind !== 'code') return
    write(next, replace)
    show(next)
  }

  function openCode(to: CodeSpot) {
    codeFrom.value = view.value?.kind === 'review' ? view.value.pr : null
    go({ kind: 'code', spot: to })
  }

  /** The Code tab, where it was left. */
  function toCode() {
    if (view.value?.kind === 'code') return
    const repo = codeRepo.value
    if (!codeAt || !sameRepo(codeAt.page, repo)) {
      codeFrom.value = null
      if (repo) go({ kind: 'code', spot: { page: { ...repo, kind: 'root', rest: '' } } })
      return
    }
    const next: View = { kind: 'code', spot: codeAt }
    write(next, false)
    view.value = next
  }

  /** The person opened a file, a folder or a branch in the Code tab. */
  function codeMoved(to: CodeSpot, { replace = false } = {}) {
    codeAt = to
    if (view.value?.kind !== 'code') return
    const next: View = { kind: 'code', spot: to }
    write(next, replace)
    view.value = next
  }

  /** `instead` is the review whose tab it takes, as Previous and Next do. */
  function openReview(pr: PrRef, title = '', instead?: PrRef) {
    // Previous and Next walk the list that was on screen last, so that is where the next one comes from too.
    if (instead) reviews.replace(instead, pr, title, listed.value)
    else reviews.open(pr, title, listed.value)
    if (split.gap.value && !split.on.value) return split.put(pr, split.gap.value)
    go({ kind: 'review', pr }, { replace: !!instead })
  }

  function closeReview(pr: PrRef) {
    const side = split.on.value && split.sideOf(pr)
    if (side) split.leave(side)
    const key = tabKey({ kind: 'review', pr })
    const at = shown.value.findIndex((tab) => tabKey({ kind: 'review', pr: tab.pr }) === key)
    if (tabKey(view.value) === key) {
      const beside = shown.value[at + 1] ?? shown.value[at - 1]
      go(beside ? { kind: 'review', pr: beside.pr } : pullsView.value)
    }
    reviews.close(pr)
  }

  /** The open reviews of the repository PR Sift was opened on, or all of them once the person looked further. */
  const shown = computed(() => {
    const repo = base.value?.repo
    return repo && !beyond.value ? reviews.tabs.value.filter((tab) => sameRepo(tab.pr, repo) || split.sideOf(tab.pr)) : reviews.tabs.value
  })

  function start() {
    if (!base.value) return
    spot.value = null
    codeAt = null
    codeFrom.value = null
    listed.value = base.value.repo
    beyond.value = !base.value.repo
    show(base.value.view)
    open.value = true
  }

  function close() {
    const steps = depth()
    open.value = false
    view.value = null
    if (!steps) return
    closing = true
    history.go(-steps)
  }

  /** One step out: from a review to where it was opened, from another tab to GitHub's page's own, and then out. */
  function escape() {
    const steps = depth()
    const away = steps > 0 && !samePlace(view.value, base.value?.view ?? null)
    if (!away) close()
    else if (view.value?.kind === 'review') history.back()
    else history.go(-steps)
  }

  /** Looks at the address GitHub shows. Returns false while the address is one of PR Sift's own. */
  function sync(moved = false): boolean {
    if (here()) return false
    under = location.href
    onOurs = false
    const next = baseAt(location.pathname)
    const before = base.value
    if (next?.key === before?.key) {
      // The page an open tab was opened on stays, unless the person moved in the history.
      if (!open.value) base.value = next
      else if (moved && next) {
        base.value = next
        show(next.view)
      }
      return true
    }
    base.value = next
    // From one pull request to another the review follows. Anything else is a page to look at.
    if (open.value && next?.view.kind === 'review' && before?.view.kind === 'review') show(next.view)
    else if (open.value) {
      open.value = false
      view.value = null
    }
    return true
  }

  /**
   * Back and Forward. GitHub hears of them only when its own page has to change. Between PR Sift's tabs, or on the way
   * back to the page still standing behind it, GitHub would load a page nobody sees.
   */
  function onHistory(event: Event) {
    const entry = here()
    if (entry || (onOurs && location.href === under)) event.stopImmediatePropagation()
    onOurs = !!entry
    if (closing) {
      closing = false
      sync()
      return
    }
    if (!entry) return void sync(true)
    if (!base.value) base.value = baseAt(location.pathname)
    if (!base.value) return
    show(entry.view)
    open.value = true
  }

  return {
    base,
    open,
    view,
    spot,
    reviews,
    split,
    shown,
    pullsRepo,
    codeRepo,
    pullsView,
    go,
    toPulls,
    back,
    goBack,
    toCode,
    openCode,
    openReview,
    codeMoved,
    closeReview,
    start,
    close,
    escape,
    sync,
    onHistory,
  }
}

export type Navigation = ReturnType<typeof useNavigation>
