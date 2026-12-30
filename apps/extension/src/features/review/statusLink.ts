import type { StatusAction, StatusBar } from '@pr-sift/core'
import type { PrRef } from '../../lib/types'

const LINKS: Partial<Record<StatusAction, { label: string; path: string }>> = {
  'resolve-conflicts': { label: 'Resolve conflicts', path: 'conflicts' },
  'view-checks': { label: 'View checks', path: 'checks' },
}

/** Where GitHub settles what stands in the way. The state beside the title links there, so it needs no bar of its own. */
export function statusLink(bar: StatusBar | null | undefined, pr: PrRef) {
  const link = bar?.action && LINKS[bar.action]
  return link ? { label: link.label, href: `https://github.com/${pr.owner}/${pr.repo}/pull/${pr.number}/${link.path}` } : null
}
