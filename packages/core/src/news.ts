export interface News {
  id: string
  /** The version that brought it. */
  since: string
}

export function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number)
  const right = b.split('.').map(Number)
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] || 0) - (right[i] || 0)
    if (difference) return Math.sign(difference)
  }
  return 0
}

/** What came after the version a person started from, so a new user never sees "new" and a skipped update still shows. */
export function unseenNews<T extends News>(
  news: readonly T[],
  { from, current, seen = [] }: { from?: string; current: string; seen?: readonly string[] },
): T[] {
  if (!from) return []
  return news.filter(({ id, since }) => compareVersions(since, from) > 0 && compareVersions(since, current) <= 0 && !seen.includes(id))
}
