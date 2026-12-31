import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useNavigation } from '@/features/nav/useNavigation'
import { addressOf } from '@/features/nav/views'
import { codeFromPath } from '@pr-sift/core'

const shop = { owner: 'acme', repo: 'shop' }
const api = { owner: 'acme', repo: 'api' }
const pr = (number: number, repo = shop) => ({ ...repo, number })

/** PR Sift, opened on one of GitHub's pages. */
function openOn(path: string) {
  history.replaceState(null, '', path)
  const nav = useNavigation()
  nav.sync()
  nav.start()
  const leads = () => (nav.back.value ? addressOf(nav.back.value) : null)
  return { nav, leads }
}

describe('the way back', () => {
  beforeEach(() => sessionStorage.clear())
  afterEach(() => history.replaceState(null, '', '/'))

  it('goes from a review opened from a link to its list, then to all repositories, and ends there', () => {
    const { nav, leads } = openOn('/acme/shop/pull/7')
    expect(leads()).toBe('/acme/shop/pulls')
    nav.goBack()
    expect(leads()).toBe('/pulls')
    nav.goBack()
    expect(location.pathname).toBe('/pulls')
    expect(leads()).toBeNull()
  })

  it('goes from a review to the list it was opened from', () => {
    const { nav, leads } = openOn('/pulls')
    nav.openReview(pr(7))
    expect(leads()).toBe('/pulls')

    nav.go({ kind: 'pulls', repo: shop })
    nav.openReview(pr(8))
    expect(leads()).toBe('/acme/shop/pulls')

    // Each tab keeps its own, whatever was on screen in between.
    nav.go({ kind: 'review', pr: pr(7) })
    expect(leads()).toBe('/pulls')
  })

  it('follows a review that is opened again from another list', () => {
    const { nav, leads } = openOn('/pulls')
    nav.openReview(pr(7))
    nav.go({ kind: 'pulls', repo: shop })
    nav.openReview(pr(7))
    expect(leads()).toBe('/acme/shop/pulls')
  })

  it('takes Previous and Next as no step', () => {
    const { nav, leads } = openOn('/pulls')
    nav.openReview(pr(7))
    nav.openReview(pr(8, api), '', pr(7))
    expect(leads()).toBe('/pulls')
  })

  it('goes from a file opened in Code to its review, and from there not into the code again', () => {
    const { nav, leads } = openOn('/acme/shop/pulls')
    nav.openReview(pr(7))
    nav.openCode({ page: codeFromPath('/acme/shop')! })
    expect(leads()).toBe('/acme/shop/pull/7')
    nav.goBack()
    expect(leads()).toBe('/acme/shop/pulls')
  })

  it('goes from the code to all repositories once the review it came from is closed or left', () => {
    const { nav, leads } = openOn('/acme/shop/pulls')
    nav.openReview(pr(7))
    nav.openCode({ page: codeFromPath('/acme/shop')! })
    nav.closeReview(pr(7))
    expect(leads()).toBe('/pulls')

    nav.go({ kind: 'review', pr: pr(8) })
    nav.openCode({ page: codeFromPath('/acme/shop')! })
    nav.toPulls()
    nav.toCode()
    expect(leads()).toBe('/pulls')
  })

  it('never closes a tab, and shows the ones of other repositories once the person looks further', () => {
    sessionStorage.setItem('pr-sift:tabs', JSON.stringify([{ pr: pr(3, api), title: '', done: 0, total: 0 }]))
    const { nav } = openOn('/acme/shop/pull/7')
    const open = () => nav.shown.value.map((tab) => `${tab.pr.repo}#${tab.pr.number}`)
    expect(open()).toEqual(['shop#7'])
    nav.goBack()
    expect(open()).toEqual(['shop#7'])
    nav.goBack()
    expect(open()).toEqual(['api#3', 'shop#7'])
  })
})
