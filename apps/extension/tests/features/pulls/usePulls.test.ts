import { flushPromises } from '@vue/test-utils'
import { effectScope, watch } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pullItem } from '@pr-sift/core/testing'
import { prefetchPulls, usePulls } from '../../../src/features/pulls/usePulls'
import type { PullListRef } from '../../../src/lib/types'
import { installChrome } from '../../helpers/chrome'
import { githubPulls } from '../../helpers/githubPulls'

const SHOP: PullListRef = { scope: 'repo', owner: 'acme', repo: 'shop' }
const numbers = (list: { number: number }[]) => list.map((pull) => pull.number)

const scopes: ReturnType<typeof effectScope>[] = []
function open(list: PullListRef = SHOP) {
  const scope = effectScope()
  scopes.push(scope)
  return scope.run(() => usePulls(list))!
}

afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop()
  vi.useRealTimers()
})

describe('usePulls', () => {
  it('shows the list before the slower checks and merge state arrive', async () => {
    const github = githubPulls([pullItem(1)])
    const { chrome } = installChrome()
    let answerState = () => {}
    chrome.runtime.sendMessage.mockImplementation((message, callback) => {
      const answer = github.respond(message)
      if (github.queries.at(-1)?.state) answerState = () => callback?.(answer)
      else callback?.(answer)
    })
    const list = open()
    await list.start()
    expect(numbers(list.pulls.value)).toEqual([1])
    expect(list.pulls.value[0]!.state).toBeUndefined()
    answerState()
    await flushPromises()
    expect(list.pulls.value[0]!.state).toEqual({ checks: 'SUCCESS', mergeable: 'MERGEABLE', mergeState: 'BLOCKED' })
  })

  it('shows the last copy at once when opened again, then the fresh one', async () => {
    const github = githubPulls([pullItem(1)])
    installChrome(github.respond)
    await open().start()
    await flushPromises()

    github.pulls = [pullItem(2), pullItem(1)]
    const again = open()
    const seen: number[][] = []
    watch(again.pulls, (pulls) => seen.push(numbers(pulls)), { flush: 'sync' })
    await again.start()
    expect(seen[0]).toEqual([1])
    expect(numbers(again.pulls.value)).toEqual([2, 1])
  })

  it('opens with the answer the pointer already asked for', async () => {
    const github = githubPulls([pullItem(1)])
    installChrome(github.respond)
    prefetchPulls(SHOP)
    prefetchPulls(SHOP)
    const list = open()
    await list.start()
    expect(numbers(list.pulls.value)).toEqual([1])
    expect(github.queries).toHaveLength(2)
  })

  it('keeps the list on screen when a refresh fails', async () => {
    const github = githubPulls([pullItem(1)])
    installChrome(github.respond)
    const list = open()
    await list.start()
    github.fail = { list: true, state: true }
    await list.refresh()
    expect(numbers(list.pulls.value)).toEqual([1])
    expect(list.problem.value).toMatchObject({ kind: 'down', detail: 'Bad gateway' })
  })

  it('ends the skeletons when only the checks fail to load', async () => {
    const github = githubPulls([pullItem(1)])
    github.fail = { state: true }
    installChrome(github.respond)
    const list = open()
    await list.start()
    await flushPromises()
    expect(list.pulls.value[0]!.state).toEqual({})
  })

  it('drops the state of a row that got new commits, and keeps the others while refreshing', async () => {
    const github = githubPulls([pullItem(1), pullItem(2)])
    installChrome(github.respond)
    const list = open()
    await list.start()
    await flushPromises()
    github.pulls = [pullItem(1, { headSha: 'new' }), pullItem(2)]
    github.fail = { state: true }
    await list.refresh()
    await flushPromises()
    expect(list.pulls.value.map((pull) => pull.state?.checks)).toEqual([undefined, 'SUCCESS'])
  })

  it('asks again while GitHub is still working out what can merge, and then stops', async () => {
    vi.useFakeTimers()
    const github = githubPulls([pullItem(1, { state: { mergeable: 'UNKNOWN', mergeState: 'UNKNOWN' } })])
    installChrome(github.respond)
    const list = open()
    await list.start()
    await vi.advanceTimersByTimeAsync(3000)
    expect(github.queries.filter((q) => q.state)).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(github.queries.filter((q) => q.state)).toHaveLength(3)
  })

  it('loads the next page below the rows already there', async () => {
    const github = githubPulls(
      Array.from({ length: 5 }, (_, i) => pullItem(i + 1)),
      { pageSize: 2 },
    )
    installChrome(github.respond)
    const list = open()
    await list.start()
    await list.more()
    await flushPromises()
    expect(numbers(list.pulls.value)).toEqual([1, 2, 3, 4])
    expect(list.pulls.value.every((pull) => pull.state?.checks === 'SUCCESS')).toBe(true)
    expect(list.page.value).toMatchObject({ total: 5, next: '4' })
  })

  it('keeps an approved row in its place through the refresh that follows, even while GitHub still lists it as waiting', async () => {
    const github = githubPulls([pullItem(1, { waiting: true }), pullItem(2)])
    installChrome(github.respond)
    const list = open()
    await list.start()
    github.pulls = [pullItem(1, { waiting: true, myReview: 'APPROVED', decision: 'APPROVED' }), pullItem(2)]
    list.reviewed(list.pulls.value[0]!, 'APPROVED')
    expect(list.pulls.value[0]).toMatchObject({ myReview: 'APPROVED', held: true })
    await flushPromises()
    expect(list.pulls.value[0]).toMatchObject({ decision: 'APPROVED', waiting: false, held: true })
  })

  it('puts what waits for you first on github.com/pulls, without repeating it', async () => {
    const own = { author: { login: 'octo-dev' } }
    const github = githubPulls([pullItem(1, own), pullItem(2, { waiting: true }), pullItem(3)])
    installChrome(github.respond)
    const list = open({ scope: 'all' })
    await list.start()
    expect(list.pulls.value.map((pull) => [pull.number, pull.waiting])).toEqual([
      [2, true],
      [1, false],
    ])
  })
})
