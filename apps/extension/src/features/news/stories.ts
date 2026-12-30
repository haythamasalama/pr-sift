import type { ClipField, ClipId } from '../../lib/clips'
import { PULLS_URL } from '../../lib/links'
import type { NewsItem } from './news'

export interface Story {
  version: string
  title: string
  text: string
  features: readonly {
    clip: ClipId
    field: ClipField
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
    text: 'Your AI in the top bar, one press on the toolbar icon, and reviews that open by themselves.',
    features: [
      {
        clip: 'ai',
        field: 'blue',
        title: 'Your AI, in the review',
        text: [
          'MCP is now a button in the top bar. It connects Claude, Codex, Cursor or Copilot to the pull request you have open.',
          'Ask what changed, or let it mark the easy files. One press undoes it.',
        ],
        where: 'MCP in the top bar',
        action: { label: 'Set it up', settings: 'ai' },
      },
      {
        clip: 'open',
        field: 'pink',
        title: 'One press on the toolbar icon',
        text: [
          'On a pull request, the PR Sift icon beside the address bar opens the review. Anywhere else it opens your settings.',
          'Can’t see the icon? Open the puzzle and pin it.',
        ],
        where: 'The PR Sift icon in your browser',
      },
      {
        clip: 'auto',
        field: 'yellow',
        title: 'Reviews that open by themselves',
        text: [
          'Rest your pointer on the PR Sift button and turn on Open automatically.',
          'The next pull request opens straight in PR Sift.',
        ],
        where: 'The PR Sift button on a pull request',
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
        field: 'purple',
        title: 'All your pull requests in one list',
        text: ['What waits for you comes first. Filter it, tick a few, and approve, merge or label them at once.'],
        where: 'GitHub’s pull requests page',
        action: { label: 'Open the list', href: PULLS_URL },
      },
    ],
  },
]
