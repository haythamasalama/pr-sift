import { computed, shallowRef, triggerRef } from 'vue'
import type { PrRef } from '../../lib/types'
import { useReviewTabs } from './reviewTabs'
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
  /** Where the Code tab is told to go. It moves by itself after that. */
  const spot = shallowRef<CodeSpot | null>(null)
  const ours = new Map<string, Entry>()
  let codeAt: CodeSpot | null = null
  /** Whose list was on screen last. Null is the list of all repositories. */
  const listed = shallowRef<RepoRef | null>(null)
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
    const path = addressOf(next, base.value?.repo ?? null)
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
    if (next.kind === 'pulls') listed.value = listRepo(next)
    view.value = next
  }

  const listRepo = (at: View & { kind: 'pulls' }) => at.repo ?? base.value?.repo ?? null

  /** Whose pull requests the tab leads to: the ones of the code on screen. A review goes back to the list it came from. */
  const pullsRepo = computed<RepoRef | null>(() => {
    const at = view.value
    if (at?.kind === 'pulls') return listRepo(at)
    if (at?.kind === 'code') return ownerAndName(at.spot.page)
    return at && sameRepo(at.pr, listed.value) ? listed.value : (base.value?.repo ?? null)
  })
  /** Whose code the tab beside it leads to. The list of all repositories keeps the one that was opened last. */
  const codeRepo = computed<RepoRef | null>(() => {
    const at = view.value
    const own = at?.kind === 'review' ? ownerAndName(at.pr) : at?.kind === 'pulls' ? listRepo(at) : null
    return own ?? (spot.value ? ownerAndName(spot.value.page) : (base.value?.repo ?? null))
  })
  const pullsView = computed<View>(() => {
    const repo = pullsRepo.value
    return !repo || sameRepo(repo, base.value?.repo ?? null) ? { kind: 'pulls' } : { kind: 'pulls', repo }
  })
  const toPulls = () => go(pullsView.value)
  /** The list of all repositories, for a PR Sift opened on it. */
  const toAll = () => go({ kind: 'pulls' })

  /** `replace` takes the place of the entry on screen, so Back skips it. */
  function go(next: View, { replace = false } = {}) {
    if (samePlace(next, view.value) && next.kind !== 'code') return
    write(next, replace)
    show(next)
  }

  const openCode = (to: CodeSpot) => go({ kind: 'code', spot: to })

  /** The Code tab, where it was left. */
  function toCode() {
    if (view.value?.kind === 'code') return
    const repo = codeRepo.value
    if (!codeAt || !sameRepo(codeAt.page, repo)) {
      if (repo) openCode({ page: { ...repo, kind: 'root', rest: '' } })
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
    if (instead) reviews.replace(instead, pr, title)
    else reviews.open(pr, title)
    go({ kind: 'review', pr }, { replace: !!instead })
  }

  function closeReview(pr: PrRef) {
    const key = tabKey({ kind: 'review', pr })
    const at = shown.value.findIndex((tab) => tabKey({ kind: 'review', pr: tab.pr }) === key)
    if (tabKey(view.value) === key) {
      const beside = shown.value[at + 1] ?? shown.value[at - 1]
      go(beside ? { kind: 'review', pr: beside.pr } : pullsView.value)
    }
    reviews.close(pr)
  }

  /** The open reviews of the repository on screen, or all of them on github.com/pulls. */
  const shown = computed(() => {
    const repo = base.value?.repo
    return repo ? reviews.tabs.value.filter((tab) => sameRepo(tab.pr, repo)) : reviews.tabs.value
  })

  function start() {
    if (!base.value) return
    spot.value = null
    codeAt = null
    listed.value = base.value.repo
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
    shown,
    pullsRepo,
    codeRepo,
    pullsView,
    go,
    toPulls,
    toAll,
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
