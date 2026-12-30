import { CHECK_CHOICES, REVIEW_CHOICES, pullFilterChoices, type PullFilterKind, type PullFilters, type PullItem } from '@pr-sift/core'

export interface FilterChoice {
  value: string
  label: string
  count?: number
  avatar?: string
  color?: string
}

export function filterKinds(pulls: PullItem[]): { kind: PullFilterKind; name: string; choices: FilterChoice[] }[] {
  const { authors, labels } = pullFilterChoices(pulls)
  return [
    {
      kind: 'author',
      name: 'Author',
      choices: authors.map((a) => ({ value: a.login, label: a.login, count: a.count, avatar: a.avatarUrl ?? '' })),
    },
    { kind: 'label', name: 'Label', choices: labels.map((l) => ({ value: l.name, label: l.name, count: l.count, color: l.color })) },
    { kind: 'review', name: 'Review', choices: [...REVIEW_CHOICES] },
    { kind: 'checks', name: 'CI checks', choices: [...CHECK_CHOICES] },
  ]
}

export function toggleFilter(filters: PullFilters, kind: PullFilterKind, value: string, on: boolean): PullFilters {
  const others = filters[kind].filter((v) => v !== value)
  return { ...filters, [kind]: on ? [...others, value] : others }
}
