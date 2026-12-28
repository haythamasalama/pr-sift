export const SITE_URL = 'https://pr-sift.haythamasalama.me/'
export const REPO_URL = 'https://github.com/haythamasalama/pr-sift'
export const INSTALL_URL = 'https://chromewebstore.google.com/detail/pr-sift/kdbgdnoafohnnojmoaaabdomgfigdhln'
// The build reads the live rating from the store and falls back to this when the store can't be reached.
export const LAST_STORE_RATING = 5
export const AUTHOR = { name: 'Haytham A. Salama', url: 'https://haythamasalama.me/', x: 'https://x.com/haythamasalama' }

export const SIBLING_APPS = [
  { logo: 'easyshoot', name: 'EasyShoot', about: 'Screenshot app for Mac', url: 'https://easyshoot.app/' },
  {
    logo: 'whatsapp-business-monitor',
    name: 'WhatsApp Business Monitor',
    about: 'Open-source WhatsApp dashboard',
    url: 'https://wbm.haythamasalama.me/',
  },
]

export const home = {
  title: 'PR Sift: review large GitHub pull requests without the noise',
  description:
    'Free Chrome extension for large GitHub pull requests. Filter files, track what you viewed, read comments in place, send private notes to your AI, and merge without AI co-authors.',
  hero: {
    lead: 'Cut a pull request down to the files that matter, and keep notes only you can see. Send them to your AI, or post them when you choose.',
    cta: 'Add to Chrome',
    install: 'Add to Chrome, it’s free',
    secondary: 'Star on GitHub',
    tryIt: 'Try it on your next big pull request.',
  },
  live: {
    full: 'Full screen',
  },
  demos: [
    ['before-after', 'list-filter', 'Before and after', '214 changed files in, the 12 that matter out.'],
    ['merge', 'git-merge', 'Merge without AI co-authors', 'Claude, Codex and other AI tools start unchecked.'],
    ['tour', 'play', 'Full tour', 'A 10-file pull request, from noise to notes.'],
    ['filters', 'funnel', 'Filters', 'Include, exclude and combine types and changes.'],
    ['review', 'list-checks', 'Review', 'Mark files and whole folders as viewed.'],
    ['claude', 'bot', 'Notes to AI', 'Copy your notes for Claude Code, Codex, Cursor or ChatGPT.'],
  ],
  notesStory: {
    title: 'Write notes on the code. Your AI fixes them.',
    lead: 'Write on any lines while you review. Notes stay in your browser until you decide otherwise.',
    cases: [
      [
        'bot',
        'Self-review your AI code',
        'You ship more code written with AI. Note what looks off, send the notes to your AI to fix, and nothing appears on the pull request.',
      ],
      ['users', 'Side notes in a team review', 'Keep your own questions and reminders while the team discusses. Nobody sees them.'],
      ['send', 'Publish only what helps', 'Turn any note into a GitHub review comment in one click. The rest stay private.'],
    ],
  },
  merge: {
    removed: 'Co-authored-by: Claude <noreply@anthropic.com>',
    added: 'Your name on your commit.',
    title: 'Merge without AI co-authors',
    lead: 'Approve and squash and merge from the review, or press Merge without AI right next to GitHub’s merge button. Claude, ChatGPT, Gemini, Copilot and other AI tools start unchecked, so they stay out of your history unless you keep them.',
    points: [
      ['user-round-x', 'AI co-authors', 'start unchecked. Real people stay checked.'],
      ['bookmark-check', 'Your choice', 'is remembered for the next merge.'],
      ['git-merge', 'Squash, merge or rebase', 'with the method on the button.'],
      ['check-check', 'Approve', 'request changes or comment from a small popover.'],
    ],
  },
  pain: {
    title: 'Big pull requests are mostly noise',
    lead: 'Reviewers keep asking GitHub for the same fixes. PR Sift ships them today.',
    issues: [
      [
        'shuffle',
        'Moved and renamed files',
        'Thousands of moved files bury a handful of real changes.',
        'https://github.com/orgs/community/discussions/159256',
        'Hide renamed files with one chip.',
      ],
      [
        'package',
        'Lock and generated files',
        'They count as files to review and hold your progress back.',
        'https://github.com/orgs/community/discussions/186824',
        'Shift-click .lock once, hidden for good.',
      ],
      [
        'hourglass',
        'Huge pull requests',
        'The Files changed page gets slow and hard to follow.',
        'https://github.com/orgs/community/discussions/183812',
        'Lazy rendering stays fast at 500 files.',
      ],
    ],
  },
  featuresIntro: {
    title: 'Everything a big review needs, in one panel.',
    lead: 'Filters, folders, progress, themes and a merge without AI co-authors, made for pull requests with hundreds of files.',
  },
  features: [
    {
      id: 'filters',
      icon: 'funnel',
      title: 'Include or exclude in one click',
      text: 'Chips come from the pull request itself. Add endings like .blade.php with + type.',
    },
    {
      id: 'folders',
      icon: 'folder-tree',
      title: 'Open, close or hide whole folders',
      text: 'One folder, its subfolders, or the whole tree. Right-click a folder to hide it. Search opens the tree to the match.',
    },
    {
      id: 'smart',
      icon: 'sparkles',
      title: 'Jump to a category',
      text: 'Tests, docs, migrations, translations, config, CI and AI files, one click under the file types.',
    },
    {
      id: 'review',
      icon: 'list-checks',
      title: 'Never read a file twice',
      text: 'Viewed files leave the list. A new push shows what changed since you looked, ready to refresh.',
    },
    {
      id: 'comments',
      icon: 'messages-square',
      title: 'Comments where the code is',
      text: 'GitHub threads show under their lines. Jump from any comment to its line.',
    },
    {
      id: 'theme',
      icon: 'sun-moon',
      title: 'Themes, code colors and sizes',
      text: 'PR Sift, GitHub, Minimal, Soft or Mono, with your pick of code colors. Make the interface or only the code larger. Light, dark or your system.',
    },
    {
      id: 'merge',
      icon: 'git-merge',
      title: 'Merge without AI, next to GitHub’s button',
      text: 'One click squashes and merges with AI co-authors left out. Real people stay credited.',
    },
    {
      id: 'notes',
      icon: 'notebook-pen',
      title: 'Private notes on any lines',
      text: 'Drag from + like on GitHub. Notes stay in your browser.',
    },
    {
      id: 'views',
      icon: 'columns-2',
      title: 'Read it your way',
      text: 'Unified or split, for every file or just one. Copy the name, path, diff or added lines.',
    },
    {
      id: 'settings',
      icon: 'sliders-horizontal',
      title: 'Settings where you need them',
      text: 'A side sheet inside the review. Every change applies right away.',
    },
  ],
  ai: {
    title: 'Ask your AI about the code you doubt',
    lead: 'Open notes become one prompt with the file, lines and code. Nothing goes to a server or into a link.',
    steps: [
      ['notebook-pen', 'Write notes', 'on the lines you doubt.'],
      ['message-square-text', 'Open Notes', 'all of them, by file.'],
      ['bot', 'Pick your AI', 'a coding agent or a chat.'],
      ['clipboard-check', 'Paste', 'into your agent or the chat that opens.'],
      ['circle-check', 'Resolve', 'what got fixed. It leaves the diff and the next prompt, and you can reopen it.'],
    ],
  },
  mcp: {
    title: 'Talk to your AI about the review you have open',
    lead: 'Connect the assistant you already use. It reads the same files you see, and what it does shows up in the review right away.',
    chat: [
      {
        ask: 'What is in this pull request?',
        answer: '1,893 files. In 1,776 of them only an import path moved. That leaves 117 to read.',
      },
      { ask: 'Mark the ones where only the path changed as viewed.', answer: 'Done, 1,776 files. Undo puts them back.' },
      {
        ask: 'What should I watch out for in the rest?',
        answer: 'A permission check was removed in Kernel.php, line 11, and one migration drops a column.',
      },
    ],
    review: {
      title: 'Move models to the domain layer',
      viewed: 1776,
      total: 1893,
      reason: 'only import paths changed',
      files: [
        { path: 'app/Http/Kernel.php', add: 1, del: 1, tag: 'Check removed', tone: 'del' },
        { path: 'database/migrations/drop_legacy_total.php', add: 12, del: 0, tag: 'Drops a column', tone: 'attention' },
        { path: 'app/Billing/Invoice.php', add: 84, del: 31, tag: '1 note', tone: 'muted' },
        { path: 'app/Billing/Tax.php', add: 40, del: 12 },
        { path: 'resources/js/invoice.ts', add: 27, del: 9 },
        { path: 'config/services.php', add: 6, del: 2 },
      ],
      diff: {
        file: 'app/Http/Kernel.php',
        removed: "$this->authorize('manage', $order);",
        added: '// checked in the domain layer',
        line: 11,
      },
    },
    points: [
      ['chart-no-axes-column', 'Ask about the changes', 'Numbers, the most changed files, or any line you search for.'],
      ['check-check', 'Clear the noise in one go', 'Describe a kind of change and every match is marked viewed.'],
      ['eye', 'Know where to look', 'Removed checks, migrations, possible secrets and missing tests, with the line.'],
      ['notebook-pen', 'Bring your notes along', 'It reads the private notes you wrote, and adds new ones when you ask.'],
      ['git-merge', 'Merge without AI', 'Ask, and the merge window opens with AI co-authors left out. You press Merge.'],
      ['shield-check', 'You stay in charge', 'Off until you turn it on. It can never comment, approve or merge.'],
    ],
    setup: 'First turn on Settings › AI › Connect an assistant.',
  },
  openSource: {
    title: 'Built in the open',
    text: 'PR Sift is open source under MIT. Read the code, report a bug or send a pull request.',
    links: [
      ['github', 'Source code', REPO_URL],
      ['bug', 'Report a bug', `${REPO_URL}/issues/new?template=bug_report.yml`],
      ['lightbulb', 'Suggest an idea', `${REPO_URL}/issues/new?template=feature_request.yml`],
      ['messages-square', 'Discussions', `${REPO_URL}/discussions`],
      ['git-pull-request', 'Contribute', `${REPO_URL}/blob/main/CONTRIBUTING.md`],
      ['history', 'Changelog', 'changelog/'],
    ],
  },
  privacy: {
    title: 'Your code stays in your browser',
    text: 'No account and no analytics. PR Sift only talks to GitHub, and to your own assistant if you connect one.',
  },
  faq: [
    ['Is PR Sift free?', 'Yes, for everyone, including at work. PR Sift is open source under the MIT license.'],
    [
      'Does it send my code anywhere?',
      'Not on its own. It only talks to GitHub, and notes go to your clipboard when you copy them. If you connect an assistant, the code you ask about goes to that assistant.',
    ],
    [
      'Can PR Sift keep Claude or ChatGPT out of my commits?',
      'Yes. When you squash and merge from PR Sift, AI co-authors such as Claude, ChatGPT, Gemini and Copilot start unchecked, so the commit only credits the people you keep. You can edit the list in Settings.',
    ],
    [
      'Can Claude, Codex or Antigravity work with the pull request I have open?',
      'Yes, in beta. Connect one from Settings, AI. Cursor, Copilot CLI and any other assistant that runs MCP servers work too. It can answer questions about the changes, mark files as viewed and add private notes. It can never comment, approve or merge.',
    ],
    [
      'Do I need a GitHub token?',
      'Not for filters, viewed files and notes. A token lets you read comments, post notes, approve and merge from the review.',
    ],
    [
      'How is it different from the GitHub file filter?',
      'It combines type and change filters, remembers hidden types, groups files, marks folders as viewed and adds private notes.',
    ],
    ['Which browsers does it support?', 'Chrome, Edge, Brave, Arc, Dia, Opera, Vivaldi and other Chromium browsers.'],
    ['Does it work on private repositories?', 'Yes, anything you can open on github.com. GitHub Enterprise Server is not supported yet.'],
  ],
}

export const guides = [
  {
    slug: 'merge-without-ai-co-authors',
    short: 'Merge without AI co-authors',
    title: 'Squash and merge without Claude, ChatGPT or Copilot as co-authors',
    description: 'Keep AI tools out of the Co-authored-by lines of your merge commits, and keep the people who did the work.',
    video: 'merge',
    sections: [
      [
        'bot',
        'Why they show up',
        'AI coding tools often add a Co-authored-by line to the commits they help write. A squash merge gathers every one of them into your history.',
      ],
      [
        'git-merge',
        'Merge from the review',
        'Press Squash and merge in PR Sift. The commit message and the co-authors open in a side sheet.',
      ],
      [
        'mouse-pointer-click',
        'Or from GitHub’s page',
        'Without opening the review, press Merge without AI next to GitHub’s merge button. It shows the message and who is left out before it merges.',
      ],
      [
        'user-round-x',
        'AI tools start unchecked',
        'Claude, ChatGPT, Gemini, Copilot, Cursor and more start unchecked. The people who wrote commits stay checked.',
      ],
      [
        'bookmark-check',
        'Your list, remembered',
        'Uncheck anyone else once and they stay unchecked next time. Edit the list, or turn it off, in Settings.',
      ],
      ['key-round', 'What you need', 'A classic GitHub token with the repo scope. PR Sift’s Create a token link fills it in.'],
    ],
  },
  {
    slug: 'self-review-ai-generated-pull-requests',
    short: 'Self-review AI pull requests',
    title: 'Self-review an AI-generated pull request with private notes',
    description: 'Check code your AI wrote before anyone else reads it, without leaving public comments.',
    video: 'notes',
    sections: [
      [
        'eye-off',
        'Hide what the AI touched by accident',
        'Lock files, formatting-only changes and generated files: shift-click their types so they stay out of the way.',
      ],
      [
        'notebook-pen',
        'Note every doubt on the line',
        'Drag over the lines and write what looks wrong. Notes stay in your browser, not on the pull request.',
      ],
      [
        'bot',
        'Send the notes back to your AI',
        'Open Notes and copy them for Claude Code, Codex, Cursor or ChatGPT. Each note carries its file, lines and code.',
      ],
      [
        'circle-check',
        'Resolve as fixes land',
        'Push the fixes, mark notes resolved, and check that changed files come back for a second look.',
      ],
      [
        'send',
        'Publish only if it helps others',
        'If a note is worth sharing with reviewers, post it to GitHub as a review comment. The rest stay private.',
      ],
    ],
  },
  {
    slug: 'review-large-pull-requests',
    short: 'Review a large pull request',
    title: 'How to review a large pull request on GitHub',
    description: 'Hide the noise, review in passes, and track what you have read.',
    video: 'tour',
    sections: [
      ['file-text', 'Read the description first', 'Decide what changes and where the risk is. A few files usually carry the decision.'],
      [
        'eye-off',
        'Hide the noise',
        'Shift-click .lock and other generated types. Open Smart filters, the sparkle beside the search, for categories and busy folders.',
      ],
      ['layers', 'Review in passes', 'Core logic, then tests, then the rest. Short sessions catch more than one long one.'],
      [
        'check-check',
        'Mark what you read',
        'Tick Viewed on files or folders and turn on Hide viewed. A new push brings changed files back, labelled Changed since last view.',
      ],
      ['notebook-pen', 'Keep doubts private', 'Write notes, ask your AI about them, then post only what still matters.'],
    ],
  },
  {
    slug: 'hide-lock-and-generated-files',
    short: 'Hide lock and generated files',
    title: 'Hide lock files and generated files in a GitHub pull request',
    description: 'Keep lock files, minified files and generated code out of every review.',
    video: 'filters',
    sections: [
      ['package', 'Why hide them', 'Nobody reads them, and they hold your viewed progress back.'],
      [
        'mouse-pointer-click',
        'Shift-click the type',
        'Shift-click or right-click a chip such as .lock. It stays hidden on every pull request.',
      ],
      ['settings', 'Hide by path', 'In the options, add patterns such as **/*.lock or **/generated/**.'],
      [
        'eye-off',
        'Hide a folder or a saved filter',
        'Right-click a folder in the tree, or a saved filter such as Tests, to hide its files. Click it again to bring them back.',
      ],
      ['eye', 'Peek when needed', 'Click the hidden count in the filter bar to see them without changing your rules.'],
    ],
  },
  {
    slug: 'filter-pull-request-files-by-type-and-status',
    short: 'Filter by type and change',
    title: 'Filter pull request files by extension and change type',
    description: 'Show only new PHP files, deleted tests or renamed files by combining filters.',
    video: 'filters',
    sections: [
      ['layers', 'Two groups', 'Types (.php, .vue, .test.ts) and changes (added, modified, deleted, renamed, with notes).'],
      ['funnel', 'Combine them', 'Inside a group chips add up. Across groups they narrow: .php and added shows new PHP files.'],
      ['plus', 'Your own endings', 'Press + type and enter .blade.php, .spec.ts or Controller.php.'],
      ['rotate-ccw', 'Start over', 'Reset filters clears chips, search and folders.'],
    ],
  },
  {
    slug: 'send-code-review-notes-to-ai',
    short: 'Send notes to AI',
    title: 'Send code review notes to Claude Code, Codex, Cursor or ChatGPT',
    description: 'Turn private notes into one prompt with the code attached.',
    video: 'claude',
    sections: [
      ['notebook-pen', 'Write notes', 'Drag from the + next to a line to cover several lines, then write your question.'],
      ['message-square-text', 'Open Notes', 'Every open note, by file. Resolved notes stay out of the prompt.'],
      [
        'bot',
        'Pick the assistant',
        'Use the arrow next to Copy: a coding agent (Claude Code, Codex, Cursor, GitHub Copilot), a chat (Claude, ChatGPT) or clipboard only.',
      ],
      [
        'clipboard-check',
        'Paste',
        'The prompt is copied with file, lines and code. Paste it into your agent; Claude and ChatGPT open in a new tab.',
      ],
    ],
  },
]

export const brand = {
  title: 'Brand and press kit',
  description: 'Logo, colors, name and screenshots for articles, posts and talks.',
  descriptions: [
    ['One line', 'Review large GitHub pull requests without the noise.'],
    [
      'Short',
      'PR Sift is a free Chrome extension for large GitHub pull requests: file filters, viewed tracking, private notes for your AI, and merging without AI co-authors.',
    ],
  ],
  colors: [
    ['Black', '#000000'],
    ['White', '#ffffff'],
    ['Gray', '#57606a'],
  ],
}
