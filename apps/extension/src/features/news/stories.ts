import type { ClipId } from '../../lib/clips'
import { PULLS_URL } from '../../lib/links'
import type { NewsItem } from './news'

export interface Story {
  version: string
  title: string
  text: string
  features: readonly {
    clip: ClipId
    title: string
    text: readonly string[]
    where: string
    action?: NewsItem['action']
  }[]
}

// What a version brought, told with a film for each part. Only for versions with something to show: the newest is on top.
export const STORIES: readonly Story[] = [
  {
    version: '1.11',
    title: 'Always one press away',
    text: 'Your AI in every review, and a filter for your language.',
    features: [
      {
        clip: 'ai',
        title: 'Your AI, in the review',
        text: [
          'MCP is now a button in the top bar. It connects Claude, Codex, Cursor or Copilot to the pull request you have open.',
          'Ask what changed, or let it mark the easy files. One press undoes it.',
        ],
        where: 'MCP in the top bar',
        action: { label: 'Set it up', settings: 'ai' },
      },
      {
        clip: 'filter',
        title: 'Filters for your language',
        text: [
          'JavaScript, Python, PHP, Go and Java are ready to add with one press.',
          'Yours becomes a button in the review. Press it, and only those files stay.',
        ],
        where: 'Filters in the settings',
        action: { label: 'Pick yours', settings: 'filters' },
      },
    ],
  },
  {
    version: '1.10',
    title: 'All your pull requests in one list',
    text: 'What waits for you comes first.',
    features: [
      {
        clip: 'pull-list',
        title: 'All your pull requests in one list',
        text: ['What waits for you comes first. Filter it, tick a few, and approve, merge or label them at once.'],
        where: 'GitHub’s pull requests page',
        action: { label: 'Open the list', href: PULLS_URL },
      },
    ],
  },
]
