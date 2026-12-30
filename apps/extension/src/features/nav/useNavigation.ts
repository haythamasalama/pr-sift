import { computed, shallowRef, triggerRef } from 'vue'
import type { PrRef } from '../../lib/types'
import { useReviewTabs } from './reviewTabs'
import { addressOf, baseAt, sameRepo, tabKey, type Base, type CodeSpot, type View } from './views'

/** What PR Sift keeps in a history entry it adds. */
interface Entry {
  /** How many entries of PR Sift's lie between this one and GitHub's own page. */
  depth: number
  view: View
}

const STATE = 'prSift'
// Set on the way to GitHub's own page, so PR Sift does not open over it again by itself.
const STAY_CLOSED = 'pr-sift:stay-closed'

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
  let closing = false
  /** The address GitHub's own page stands on, behind PR Sift, and whether the entry on screen is one of PR Sift's. */
  let under = location.href
  let onOurs = false

  // An address PR Sift added that was reloaded, or opened from a link, is GitHub's own page now.
  if (history.state?.[STATE]) history.replaceState(withoutOurs(history.state), '')

  const here = (): Entry | null => (history.state?.[STATE] as Entry | undefined) ?? ours.get(entryKey()) ?? null
  const depth = () => here()?.depth ?? 0

  const address = computed(() => (view.value ? addressOf(view.value, base.value?.repo ?? null) : ''))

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
    view.value = next
  }

  /** `replace` takes the place of the entry on screen, so Back skips it. */
  function go(next: View, { replace = false } = {}) {
    if (tabKey(next) === tabKey(view.value) && next.kind !== 'code') return
    write(next, replace)
    show(next)
  }

  const openCode = (to: CodeSpot) => go({ kind: 'code', spot: to })

  /** The Code tab, where it was left. */
  function toCode() {
    if (view.value?.kind === 'code') return
    if (!codeAt) {
      if (base.value?.repo) openCode({ page: { ...base.value.repo, kind: 'root', rest: '' } })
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
      go(beside ? { kind: 'review', pr: beside.pr } : { kind: 'pulls' })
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
    const away = steps > 0 && tabKey(view.value) !== tabKey(base.value?.view ?? null)
    if (!away) close()
    else if (view.value?.kind === 'review') history.back()
    else history.go(-steps)
  }

  /** Leaves PR Sift for GitHub's page of what is on screen. */
  function toGithub() {
    if (!depth()) return close()
    try {
      sessionStorage.setItem(STAY_CLOSED, location.pathname)
    } catch {
      // Without storage PR Sift may open over the page again, if it is set to open by itself.
    }
    location.reload()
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

  /** The page the person asked GitHub for a moment ago, once. */
  function takeStayClosed(): boolean {
    try {
      const path = sessionStorage.getItem(STAY_CLOSED)
      sessionStorage.removeItem(STAY_CLOSED)
      return path === location.pathname
    } catch {
      return false
    }
  }

  return {
    base,
    open,
    view,
    spot,
    address,
    reviews,
    shown,
    go,
    toCode,
    openCode,
    openReview,
    codeMoved,
    closeReview,
    start,
    close,
    escape,
    toGithub,
    sync,
    onHistory,
    takeStayClosed,
  }
}

export type Navigation = ReturnType<typeof useNavigation>
