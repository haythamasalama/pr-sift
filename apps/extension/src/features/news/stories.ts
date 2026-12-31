import type { Component } from 'vue'
import { ArrowLeft, BookOpen, CircleX, FileCode, Shapes, ToggleRight } from '@lucide/vue'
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
  /** What needs no film. */
  also?: readonly { icon: Component; name: string; text: string }[]
}

// What a version brought, told with a film for each part. Only for versions with something to show: the newest is on top.
export const STORIES: readonly Story[] = [
  {
    version: '1.12',
    title: 'Everything in one place',
    text: 'The code, the pull requests and every review you open, side by side.',
    features: [
      {
        clip: 'tabs',
        title: 'What you open stays open',
        text: ['Read a review, look at the code, open another and come back. Each one is a tab, right where you left it.'],
        where: 'The top of PR Sift, or its side',
        action: { label: 'Try it', href: PULLS_URL },
      },
      {
        clip: 'code',
        title: 'Read the whole repository',
        text: ['The code opens in the same view as a review. One box finds files by name, and words inside them.'],
        where: 'The PR Sift button on any repository',
      },
      {
        clip: 'looks',
        title: 'A new look, and nine themes',
        text: ['Calmer, clearer and easier to read. Pick a theme, the code colors and your file icons from one small menu.'],
        where: 'The palette, beside the settings',
        action: { label: 'Pick yours', settings: 'appearance' },
      },
      {
        clip: 'states',
        title: 'See what a pull request waits for',
        text: ['One button says what matters most. Press it for the rest, and for what settles each one.'],
        where: 'Under the title of a review',
      },
      {
        clip: 'note',
        title: 'Notes that stay out of the way',
        text: ['One white card, with its lines beside it.', 'Copy prompt hands every open note to your AI.'],
        where: 'The + beside a line',
      },
    ],
    also: [
      { icon: ArrowLeft, name: 'Back', text: 'One arrow takes you where you came from.' },
      { icon: FileCode, name: 'Open in Code', text: 'See the whole file, right from a review.' },
      { icon: BookOpen, name: 'READMEs', text: 'They read as they do on GitHub.' },
      { icon: Shapes, name: 'File icons', text: 'Soft, Material or Plain.' },
      { icon: ToggleRight, name: 'Hide viewed', text: 'A switch now, always in the same place.' },
      { icon: CircleX, name: 'Close a pull request', text: 'Press its state, without leaving.' },
    ],
  },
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
