export const SITE_URL = 'https://pr-sift.haythamasalama.me/'
export const REPO_URL = 'https://github.com/haythamasalama/pr-sift'
export const INSTALL_URL = 'https://chromewebstore.google.com/detail/pr-sift/kdbgdnoafohnnojmoaaabdomgfigdhln'
// The store's own dashboard counts visits by these tags, so the site itself needs no analytics.
export const storeLink = (place) => `${INSTALL_URL}?utm_source=pr-sift-site&utm_medium=website&utm_campaign=${place}`
// The build reads the live rating from the store and falls back to this when the store can't be reached.
export const LAST_STORE_RATING = 5
export const AUTHOR = { name: 'Haytham A. Salama', url: 'https://haythamasalama.me/', x: 'https://x.com/haythamasalama' }

export const home = {
  title: 'PR Sift: review large GitHub pull requests without the noise',
  description:
    'Free Chrome extension for large GitHub pull requests. Hide the noise, read only what a new push changed, merge without AI co-authors and ask your own AI.',
  hero: {
    lead: 'The code, your pull requests and every review, in one window on GitHub. PR Sift hides the noise, so you see what matters.',
    cta: 'Add to Chrome',
    install: 'Add to Chrome, it’s free',
    secondary: 'Star on GitHub',
  },
  // The features in the order the home page tells them, one review from the list to the merge (REVIEW_SHOTS in
  // src/story/shots.js). Only the Markdown copy for agents prints `lead` and `more`.
  features: [
    {
      id: 'list',
      field: 'pink',
      title: 'All your pull requests in one list',
      steps: ['What waits for you comes first', 'Tick a few', 'Approve them at once'],
      lead: 'What waits for you comes first. Tick a few, and approve or label them at once.',
      more: [
        'It opens from the PR Sift button on GitHub’s pull requests pages, for one repository or for all of them.',
        'Click a label, author or status to filter by it. Group by author, status, owner or repository.',
        'Approve, label, merge or close the ones you tick together. Needs a GitHub token.',
      ],
    },
    {
      id: 'hide',
      field: 'yellow',
      title: 'Hide the noise',
      lead: 'Most files in a big pull request are not worth your time.',
      steps: ['208 files, and most are noise', 'Shift-click what you don’t need', '10 files left. Start here'],
      more: [
        'Click a file type to see only those files. Shift-click a type or a folder to hide it on every pull request.',
        'Quick filters show only tests, docs, migrations or config. Filter by added, modified, deleted or renamed too.',
      ],
    },
    {
      id: 'ai',
      field: 'blue',
      title: 'Leave notes. Hand them to your AI',
      lead: 'Keep your questions beside the code. Only you see them, until you post them.',
      steps: ['Notes stay on their lines', 'See them all together', 'Copy one prompt for your AI'],
      more: ['Copy every open note as one prompt for your AI, with the file, lines and code.'],
    },
    {
      id: 'push',
      field: 'purple',
      title: 'Read only what changed',
      steps: ['Mark each file as you read', 'Someone pushes two commits', 'Only three files come back'],
      lead: 'A new push should not send you back to the start.',
      more: ['PR Sift remembers every file you read. When a push lands, only the files that changed come back.'],
    },
    {
      id: 'merge',
      field: 'green',
      title: 'Merge without AI co-authors',
      steps: ['Press Squash and merge', 'AI tools start unchecked', 'People stay. Merge'],
      lead: 'Your history credits the people who did the work.',
      more: [
        'Claude, ChatGPT, Gemini, Copilot and other AI tools start unchecked when you squash and merge.',
        'Merge from the review, or with Merge without AI next to GitHub’s own button. If it is blocked, the reason shows at the top.',
      ],
    },
  ],
  themes: {
    title: 'Make it yours',
    lead: 'Nine themes and nine sets of code colors, in light and dark.',
    looks: [
      ['prsift', 'PR Sift'],
      ['github', 'GitHub'],
      ['soft', 'Soft'],
      ['catppuccin', 'Catppuccin'],
      ['rose-pine', 'Rosé Pine'],
      ['tokyo-night', 'Tokyo Night'],
      ['everforest', 'Everforest'],
      ['gruvbox', 'Gruvbox'],
      ['mono', 'Mono'],
    ],
  },
  small: {
    title: 'And the small things',
    items: [
      ['Pictures, before and after', 'Both versions side by side, with their size.', 'pictures', 'sand'],
      ['Comments in the code', 'GitHub’s threads show under their lines.', 'comments', 'coral'],
      ['Unified or split', 'For every file, or for just one.', 'split', 'blue'],
      ['Find in page', 'Ctrl+F or Cmd+F reaches every file.', 'find', 'yellow'],
      ['Saved filters', 'Keep the types and folders you picked, by name.', 'filters', 'pink'],
      ['Works on a slow connection', 'What fails to load is asked for again.', 'slow', 'green'],
    ],
  },
  mcp: {
    title: 'Ask your AI about the review you have open',
    lead: 'Connect the assistant you already use. It reads the same files you see, and what it does shows up in the review right away.',
    points: [
      ['Ask about the changes', 'Numbers, the most changed files, or any line you search for.'],
      ['Clear the noise in one go', 'Describe a kind of change and every match is marked viewed.'],
      ['Know where to look', 'Removed checks, migrations, possible secrets and missing tests, with the line.'],
      ['Bring your notes along', 'It reads the private notes you wrote, and adds new ones when you ask.'],
      ['Merge without AI', 'Ask, and the merge window opens with AI co-authors left out. You press Merge.'],
      ['You stay in charge', 'Off until you turn it on. It can never comment, approve or merge.'],
    ],
    setup: 'First turn on Settings › MCP › Connect your AI.',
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
      'Yes, in beta. Connect one from Settings › MCP. Cursor, Copilot CLI and any other assistant that runs MCP servers work too. It can answer questions about the changes, mark files as viewed and add private notes. It can never comment, approve or merge.',
    ],
    [
      'Do I need a GitHub token?',
      'Not for filters, viewed files, notes or your assistant. A token lets you see your pull request list, read comments, post notes, approve and merge.',
    ],
    [
      'Can I approve or merge several pull requests at once?',
      'Yes. Open PR Sift on GitHub’s pull requests page, tick the ones you want, then approve, label, merge or close them together. It needs a GitHub token.',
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
    icon: 'git-merge',
    short: 'Merge without AI co-authors',
    title: 'Squash and merge without Claude, ChatGPT or Copilot as co-authors',
    description: 'Keep AI tools out of the Co-authored-by lines of your merge commits, and keep the people who did the work.',
    film: 'merge',
    sections: [
      [
        'bot',
        'Why they show up',
        'AI coding tools often add a Co-authored-by line to the commits they help write. A squash merge gathers every one of them into your history.',
      ],
      [
        'git-merge',
        'Merge from the review',
        'Press Squash and merge in PR Sift. A small window opens under the button, and Message and co-authors shows who is on the commit.',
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
    icon: 'eye',
    short: 'Review AI-written pull requests',
    title: 'How to review an AI-written pull request',
    description:
      'A short order of work for code an AI wrote: cut the noise, read the risky files first, note your doubts, and check only what the fixes changed.',
    film: 'note',
    sections: [
      [
        'eye-off',
        'Hide what nobody needs to read',
        'AI tools touch lock files, translations, snapshots and docs on the way. Shift-click their types or folders in PR Sift and they stay hidden on every pull request.',
      ],
      [
        'list-filter',
        'Clear the repeated edits',
        'One rename can change an import in hundreds of files. Connect your assistant and ask it to mark the files where only an import path changed as viewed. You see which ones, and Undo puts them back.',
      ],
      [
        'shield-check',
        'Read the risky files first',
        'Start with permissions, migrations, payments and anything that deletes. Then the logic, then the tests: look for the case that has no test.',
      ],
      [
        'notebook-pen',
        'Write each doubt on its line',
        'Drag over the lines and write what looks wrong. Notes stay in your browser, not on the pull request.',
      ],
      [
        'bot',
        'Send the notes back to be fixed',
        'Open Notes and copy them for Claude Code, Codex, Cursor or ChatGPT. Each note carries its file, lines and code.',
      ],
      [
        'refresh-cw',
        'After the fix, read only what changed',
        'A new push brings back only the files that changed since you read them, labelled Changed since last view.',
      ],
      [
        'git-merge',
        'Merge under your own name',
        'AI co-authors start unchecked when you squash and merge, so the commit credits the people who did the work.',
      ],
    ],
  },
  {
    slug: 'connect-your-ai-assistant-mcp',
    icon: 'plug',
    short: 'Connect your AI (MCP)',
    title: 'Ask your AI about the pull request you have open',
    description:
      'Connect Claude Code, Codex, Antigravity, Cursor, Copilot CLI or any MCP client to PR Sift, then ask about the changes in plain words. In beta.',
    setup: true,
    sections: [
      ['toggle-right', 'Turn it on', 'In PR Sift, open Settings, then MCP, and turn on Connect your AI. It is off until you do.'],
      [
        'terminal',
        'Add PR Sift to your assistant',
        'Pick your assistant above and run its command once. It needs Node.js on your computer.',
      ],
      [
        'git-pull-request',
        'Open a pull request',
        'Keep the review open in the browser and your assistant running. They talk over your own computer.',
      ],
      [
        'message-square-code',
        'Ask in plain words',
        'What changed here? Which files changed most? What should I watch out for? Mark every file where only the import path changed as viewed.',
      ],
      ['undo-2', 'Check what it did', 'A bar in the review says how many files it marked, with Show only these and Undo.'],
      [
        'shield-check',
        'What it can’t do',
        'It can never comment, approve or merge. It can open the merge window with AI co-authors left out, and you press Merge. The code you ask about goes to the assistant you connected.',
      ],
    ],
  },
  {
    slug: 'review-large-pull-requests',
    icon: 'list-checks',
    short: 'Review a large pull request',
    title: 'How to review a large pull request on GitHub',
    description: 'Hide the noise, review in passes, and track what you have read.',
    film: 'hide',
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
    icon: 'eye-off',
    short: 'Hide lock and generated files',
    title: 'Hide lock files and generated files in a GitHub pull request',
    description: 'Keep lock files, minified files and generated code out of every review.',
    film: 'hide',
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
    icon: 'funnel',
    short: 'Filter by type and change',
    title: 'Filter pull request files by extension and change type',
    description: 'Show only new PHP files, deleted tests or renamed files by combining filters.',
    film: 'filter',
    sections: [
      ['layers', 'Two groups', 'Types (.php, .vue, .test.ts) and changes (added, modified, deleted, renamed, with notes).'],
      ['funnel', 'Combine them', 'Inside a group chips add up. Across groups they narrow: .php and added shows new PHP files.'],
      ['plus', 'Your own endings', 'Press + type and enter .blade.php, .spec.ts or Controller.php.'],
      ['rotate-ccw', 'Start over', 'Reset filters clears chips, search and folders.'],
    ],
  },
  {
    slug: 'send-code-review-notes-to-ai',
    icon: 'message-square-text',
    short: 'Send notes to AI',
    title: 'Send code review notes to Claude Code, Codex, Cursor or ChatGPT',
    description: 'Turn private notes into one prompt with the code attached.',
    film: 'copy',
    sections: [
      ['notebook-pen', 'Write notes', 'Drag from the + next to a line to cover several lines, then write your question.'],
      ['message-square-text', 'Open Notes', 'Every open note, by file. Resolved notes stay out of the prompt.'],
      ['bot', 'Copy the prompt', 'Press Copy prompt. It has the file, the lines and the code of each note.'],
      ['clipboard-check', 'Paste', 'Paste it into Claude Code, Codex, Cursor, ChatGPT or any other AI.'],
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
      'PR Sift is a free Chrome extension for large GitHub pull requests. It hides the noise, shows only what a new push changed, merges without AI co-authors and lets your own AI answer questions about the review.',
    ],
  ],
  colors: [
    ['Black', '#000000'],
    ['White', '#ffffff'],
    ['Panel', '#f3f3f3'],
    ['Dark panel', '#1a1a1a'],
  ],
  // The colour behind a window. Light and dark, the same names as the tokens in style.css.
  fields: [
    ['Pink', '#ffb3d9', '#7d315b'],
    ['Yellow', '#ffd04a', '#755a10'],
    ['Purple', '#7c4ddb', '#4b2d8f'],
    ['Green', '#a6f0b5', '#205a37'],
    ['Coral', '#ff9f8c', '#863f32'],
    ['Blue', '#9cc8ff', '#245089'],
    ['Sand', '#e9e6db', '#2e2e2e'],
  ],
}
