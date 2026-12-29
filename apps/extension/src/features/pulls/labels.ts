import type { PullItem, PullLabel } from '@pr-sift/core'
import { GhError, gh } from '../review/github'

type Repo = Pick<PullItem, 'owner' | 'repo'>

const PAGE = 100
const MAX_PAGES = 10
const KEEP = 5 * 60_000
// Readable on light and dark, and told apart at a glance.
const COLORS = ['0e8a16', '1d76db', '8957e5', 'd93f0b', 'bf8700', '0b8f7d', 'c2418b']

const kept = new Map<string, { at: number; labels: Promise<PullLabel[]> }>()
const keyOf = ({ owner, repo }: Repo) => `${owner}/${repo}`.toLowerCase()
const pathOf = ({ owner, repo }: Repo) => `/repos/${owner}/${repo}`

async function fetchLabels(repo: Repo): Promise<PullLabel[]> {
  const all: PullLabel[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const labels = await gh<PullLabel[]>(`${pathOf(repo)}/labels?per_page=${PAGE}&page=${page}`)
    all.push(...labels.map(({ name, color }) => ({ name, color })))
    if (labels.length < PAGE) break
  }
  return all
}

/** Every label of a repository, kept for a few minutes so the next row opens at once. */
export function repoLabels(repo: Repo): Promise<PullLabel[]> {
  const found = kept.get(keyOf(repo))
  if (found && Date.now() - found.at < KEEP) return found.labels
  const labels = fetchLabels(repo)
  kept.set(keyOf(repo), { at: Date.now(), labels })
  labels.catch(() => kept.delete(keyOf(repo)))
  return labels
}

export async function createLabel(repo: Repo, name: string): Promise<PullLabel> {
  const color = COLORS[[...name].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % COLORS.length]!
  await gh(`${pathOf(repo)}/labels`, 'POST', { name, color })
  kept.delete(keyOf(repo))
  return { name, color }
}

export async function setLabel(pull: PullItem, name: string, on: boolean): Promise<void> {
  const path = `${pathOf(pull)}/issues/${pull.number}/labels`
  if (on) return void (await gh(path, 'POST', { labels: [name] }))
  try {
    await gh(`${path}/${encodeURIComponent(name)}`, 'DELETE')
  } catch (e) {
    // Someone took it off already.
    if (!(e instanceof GhError && e.status === 404 && /label does not exist/i.test(e.message))) throw e
  }
}
