import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LoadProblem from '../../../src/features/review/LoadProblem.vue'
import type { ProblemKind } from '../../../src/features/review/problem'
import { installChrome } from '../../helpers/chrome'

const show = (kind: ProblemKind, more: { detail?: string; status?: number; until?: number } = {}) =>
  mount(LoadProblem, {
    props: { problem: { kind, detail: 'raw message', ...more }, owner: 'acme', repo: 'shop', url: 'https://github.com/acme/shop/pull/1' },
  })
const actions = (wrapper: ReturnType<typeof show>) => wrapper.findAll('button, a').map((b) => b.text())

describe('LoadProblem', () => {
  it.each<[ProblemKind, string, string[]]>([
    ['offline', 'No internet connection', ['Try again']],
    ['timeout', 'GitHub is taking too long to answer', ['Try again']],
    ['network', 'Could not reach GitHub', ['Try again']],
    ['down', 'GitHub is having a problem', ['Try again', 'GitHub status']],
    ['limit', 'GitHub asked PR Sift to wait', ['Try again']],
    ['token', 'Your GitHub token stopped working', ['Update token', 'Create a token']],
    ['connect', 'Connect GitHub to open this review', ['Connect GitHub', 'Try again']],
    ['access', 'Your token can’t see acme/shop', ['Update token', 'Create a token']],
    ['sso', 'acme uses single sign-on', ['Open my tokens', 'Try again']],
    ['missing', 'This pull request can’t be opened', ['Open on GitHub', 'Try again']],
    ['updated', 'PR Sift was updated', ['Reload the page']],
  ])('says what a %s problem is and offers what fixes it', (kind, title, expected) => {
    const wrapper = show(kind, { until: Date.now() + 60_000 })
    expect(wrapper.get('[role="alert"]').text()).toContain(title)
    expect(wrapper.text()).not.toContain('raw message')
    expect(actions(wrapper)).toEqual(expected)
  })

  it('speaks about the repository when its code could not open', () => {
    const wrapper = mount(LoadProblem, {
      props: {
        problem: { kind: 'missing', detail: '' },
        what: 'code',
        owner: 'acme',
        repo: 'shop',
        url: 'https://github.com/acme/shop',
      },
    })
    expect(wrapper.text()).toContain('This repository can’t be opened')
    expect(wrapper.text()).not.toContain('pull request')
  })

  it("shows GitHub's own words for anything else, and tries again on a click", async () => {
    const wrapper = show('unknown', { status: 422, detail: 'Validation Failed' })
    expect(wrapper.text()).toContain('GitHub said: “Validation Failed”')
    expect(actions(wrapper)).toEqual(['Try again', 'Copy details'])
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
  })

  it('opens the page where the token is typed', async () => {
    const { sent } = installChrome()
    await show('token').get('button').trigger('click')
    expect(sent).toEqual([{ type: 'options', section: 'token' }])
  })

  it('says how long a limit lasts', () => {
    const wrapper = show('limit', { status: 403, detail: 'API rate limit exceeded', until: Date.now() + 12 * 60_000 - 1000 })
    expect(wrapper.text()).toContain('all its requests for this hour')
    expect(wrapper.text()).toContain('About 12 minutes left')
  })
})
