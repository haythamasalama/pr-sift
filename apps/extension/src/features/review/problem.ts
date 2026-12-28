import { ConnectionError } from '../../lib/net'
import { GhError, ReloadedError, UnsureError, reason } from './github'
import { NeedsTokenError } from './pull'

export type ProblemKind =
  'offline' | 'timeout' | 'network' | 'down' | 'limit' | 'token' | 'connect' | 'access' | 'sso' | 'missing' | 'updated' | 'unknown'

export interface Problem {
  kind: ProblemKind
  /** What GitHub or the browser said, for a problem without words of its own. */
  detail: string
  /** GitHub's status code, when it answered. */
  status?: number
  /** For `limit`: when to try again. */
  until?: number
}

const SSO = /saml|single sign-on|\bsso\b/i
const LIMIT_WAIT = 60_000

/** Sorts what went wrong by what fixes it. */
export function problemOf(e: unknown): Problem {
  const detail = reason(e)
  if (e instanceof ConnectionError) return { kind: e.failure === 'interrupted' ? 'network' : e.failure, detail }
  if (e instanceof ReloadedError) return { kind: 'updated', detail }
  if (e instanceof NeedsTokenError) return { kind: 'connect', detail }
  if (!(e instanceof GhError)) return { kind: 'unknown', detail }
  const { status, retryAt } = e
  const found = (kind: ProblemKind): Problem => ({ kind, detail, status })
  if (status === 401) return found('token')
  if (status === 429 || /rate limit/i.test(detail) || (status === 403 && retryAt))
    return { ...found('limit'), until: retryAt ?? Date.now() + LIMIT_WAIT }
  if (SSO.test(detail)) return found('sso')
  if (status === 404) return found('missing')
  if (status === 403) return found('access')
  return found(status >= 500 ? 'down' : 'unknown')
}

/** Problems that pass by themselves, so the load is tried again without a click. */
export const passes = ({ kind, until = 0 }: Problem) =>
  kind === 'offline' || kind === 'timeout' || kind === 'network' || kind === 'down' || (kind === 'limit' && Date.now() >= until)

export type Fix = 'token' | 'sso' | 'github' | 'reload'

/** Why an action did not work, and the one step that helps. */
export interface ActionProblem {
  title?: string
  text: string
  fix?: Fix
}

export const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

// GitHub's own reason tells a missing permission apart from a repository the token cannot see or a pending SSO step.
export function explain(error: unknown, action: 'review' | 'merge'): ActionProblem {
  if (error instanceof UnsureError)
    return {
      title: 'GitHub did not answer, so this may have gone through.',
      text: 'Check the pull request before you try again.',
      fix: 'github',
    }
  const { kind, detail, status, until = 0 } = problemOf(error)
  switch (kind) {
    case 'token':
      return {
        title: `${action === 'merge' ? 'Not merged' : 'Not sent'}. Your GitHub token stopped working.`,
        text: action === 'merge' ? 'Update it, then merge again.' : 'Update it, then try again. Your comment is kept.',
        fix: 'token',
      }
    case 'limit':
      return { title: 'GitHub asked PR Sift to wait.', text: `Try again at ${clock(until)}.` }
    case 'down':
      return { title: 'GitHub is having a problem.', text: 'Check the pull request before you try again.', fix: 'github' }
    case 'updated':
      return { title: 'PR Sift was updated.', text: 'Reload this page to keep going.', fix: 'reload' }
    case 'sso':
      return {
        title: 'This organization uses single sign-on.',
        text: 'On GitHub, open your token, choose Configure SSO and authorize the organization, then try again.',
        fix: 'sso',
      }
    case 'missing':
    case 'access': {
      const said = detail.replace(/\.$/, '').trim()
      const advice =
        kind === 'missing'
          ? 'Your token can’t see this repository. Use a classic token with the repo scope, then try again.'
          : `Your token can’t ${action} here. Use a classic token with the repo scope, and check that you can ${action} in this repository.`
      return { text: said && !/^(not found|request failed)$/i.test(said) ? `${advice} GitHub said: “${said}.”` : advice, fix: 'token' }
    }
  }
  return { text: status === 409 ? 'New commits were pushed. Refresh the review and try again.' : detail }
}
