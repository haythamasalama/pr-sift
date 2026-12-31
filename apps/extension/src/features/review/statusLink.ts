import type { StatusAction } from '@pr-sift/core'
import type { PrRef } from '../../lib/types'

const LINKS: Partial<Record<StatusAction, { label: string; path: string }>> = {
  'resolve-conflicts': { label: 'Resolve the conflicts on GitHub', path: 'conflicts' },
  'view-checks': { label: 'See the checks on GitHub', path: 'checks' },
}

/** Where GitHub settles what PR Sift can't. */
export function statusLink(action: StatusAction | undefined, pr: PrRef) {
  const link = action && LINKS[action]
  return link ? { label: link.label, href: `https://github.com/${pr.owner}/${pr.repo}/pull/${pr.number}/${link.path}` } : null
}
