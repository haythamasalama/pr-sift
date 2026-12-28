import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { GhError, ReloadedError, UnsureError, gh, tokenRejected } from '../../../src/features/review/github'
import { explain, problemOf } from '../../../src/features/review/problem'
import { NeedsTokenError } from '../../../src/features/review/pull'
import { ConnectionError } from '../../../src/lib/net'
import { installChrome } from '../../helpers/chrome'

const SOON = Date.now() + 60_000

describe('problemOf', () => {
  it.each<[string, unknown, string]>([
    ['a dropped connection', new ConnectionError('interrupted'), 'network'],
    ['a slow answer', new ConnectionError('timeout'), 'timeout'],
    ['an updated extension', new ReloadedError(), 'updated'],
    ['a session that cannot read the diff', new NeedsTokenError('x'), 'connect'],
    ['a refused token', new GhError('401: Bad credentials', 401), 'token'],
    ['the hourly limit', new GhError('403: API rate limit exceeded for user ID 1.', 403, SOON), 'limit'],
    ['a short burst', new GhError('429: Too many requests', 429), 'limit'],
    ['single sign-on', new GhError('403: Resource protected by organization SAML enforcement.', 403), 'sso'],
    ['a missing permission', new GhError('403: Resource not accessible by personal access token', 403), 'access'],
    ['a missing pull request', new GhError('404: Not Found', 404), 'missing'],
    ['GitHub being down', new GhError('502: Server Error', 502), 'down'],
    ['anything else', new Error('odd'), 'unknown'],
  ])('sorts %s', (_name, error, kind) => {
    expect(problemOf(error).kind).toBe(kind)
  })

  it('keeps the time GitHub gave for the next request', () => {
    expect(problemOf(new GhError('403: API rate limit exceeded', 403, SOON)).until).toBe(SOON)
  })
})

describe('explain', () => {
  it('says a bad token stopped the action, and offers to update it', () => {
    const { title, fix } = explain(new GhError('401: Bad credentials', 401), 'merge')
    expect(title).toBe('Not merged. Your GitHub token stopped working.')
    expect(fix).toBe('token')
  })

  it('never calls a merge without an answer a failure', () => {
    const { title, fix } = explain(new UnsureError('timeout'), 'merge')
    expect(title).toContain('may have gone through')
    expect(fix).toBe('github')
  })
})

describe('tokenRejected', () => {
  it('is on once GitHub refuses the saved token, and off after the next answer', async () => {
    let status = 401
    const { store } = installChrome(() => ({ ok: status === 200, status, data: { message: 'Bad credentials' } }))
    store.token = 'old'
    await expect(gh('/user')).rejects.toThrow('stopped working')
    await flushPromises()
    expect(tokenRejected.value).toBe(true)
    status = 200
    await gh('/user')
    expect(tokenRejected.value).toBe(false)
  })

  it('stays off when no token is saved', async () => {
    installChrome()
    await expect(gh('/user')).rejects.toThrow()
    await flushPromises()
    expect(tokenRejected.value).toBe(false)
  })
})
