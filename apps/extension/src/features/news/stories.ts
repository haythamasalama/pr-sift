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

/** The newest version. Its large things are told by the window in everything.ts, and these need no more than a line. */
export const LATEST = {
  version: '1.15',
  title: 'Everything in one place',
  text: 'The code, the pull requests and every review you open, side by side.',
  /** The part of the story that is new in it. */
  fresh: { part: 'side-by-side', name: 'two at a time' },
  /** What a smaller version brought since. */
  since: {
    version: '1.13 to 1.15',
    items: [
      { name: 'Tabs for files', text: 'Double-click a file to keep its tab. Alt+1 to Alt+9 move between them.' },
      { name: 'Two sides', text: 'Drag a tab, right-click it, or press the split button.' },
      { name: 'Show differences', text: 'Under two files, it colors the lines that are not the same.' },
      { name: 'Lighter on long files', text: 'Only the lines near your screen are drawn in full.' },
      { name: 'Search a review', text: 'The same box finds words in the changes, in viewed and hidden files too.' },
      { name: 'Nothing missed in silence', text: 'When a file could not be searched, it is named.' },
      { name: 'Find in a file', text: 'Cmd/Ctrl+F marks every match, and Enter walks them.' },
      { name: 'Go to a function', text: 'Press its name to see where it is defined and used.' },
      { name: 'A smaller merge window', text: 'The method and the title. The rest is one press away.' },
      { name: 'What’s new, beside your tabs', text: 'A dot marks a version you have not read about.' },
      { name: 'A clear file tree', text: 'The scrollbar no longer covers the icons of changed files.' },
    ],
  },
  also: [
    { name: 'Back', text: 'One arrow takes you to where you came from.' },
    { name: 'Open in Code', text: 'See the whole file, right from a review.' },
    { name: 'READMEs', text: 'They read as they do on GitHub.' },
    { name: 'Tabs on the side', text: 'On top or in the sidebar. You pick.' },
    { name: 'File icons', text: 'Soft, Material or Plain.' },
    { name: 'Hide viewed', text: 'A switch now, always in the same place.' },
    { name: 'Close a pull request', text: 'It can delete the branch too.' },
  ],
} as const

// What the versions before it brought, told with a film for each part. Only those with something to show, the newest on top.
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
          'MCP in Settings connects Claude, Codex, Cursor or Copilot to the pull request you have open.',
          'Ask what changed, or let it mark the easy files. One press undoes it.',
        ],
        where: 'Settings, then MCP',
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
