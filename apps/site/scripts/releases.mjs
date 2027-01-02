// The changelog in short, newest first, in the words of whoever uses PR Sift. The full text and the dates come from CHANGELOG.md,
// and the build stops when a released version has no entry here. Three items or more get an icon each and the version gets
// room; fewer are a fix or two and take one row.
export const RELEASES = [
  {
    version: '1.15.1',
    title: 'The word that changed',
    items: [
      ['', 'Changed words', 'In a line that changed, the words that changed stand out.'],
      ['', 'Long lines', 'They wrap in Unified too, so nothing hides off the screen.'],
    ],
  },
  {
    version: '1.15.0',
    title: 'Two at a time',
    text: 'Files are tabs now, and a tab dragged to the side puts two files or two reviews beside each other.',
    items: [
      ['panel-top', 'Tabs for files', 'Double-click a file to keep its tab. Alt+1 to Alt+9 move between them.'],
      ['columns-2', 'Two files', 'Drag a tab onto a half, right-click it, or press the split button.'],
      ['file-diff', 'Show differences', 'It colors the lines that are not the same, and both files scroll together.'],
      ['git-merge', 'Two reviews', 'Each side keeps its own files, Approve and Merge.'],
      ['zap', 'Lighter on long files', 'Only the lines near your screen are drawn in full.'],
    ],
  },
  {
    version: '1.14.0',
    title: 'Search every change',
    text: 'Look for a word in a pull request, and walk from match to match across its files.',
    items: [
      ['search', 'Search a review', 'The same box finds words in the changes, in viewed and hidden files too.'],
      ['file-check', 'Nothing missed in silence', 'When a file could not be searched, it is named.'],
    ],
  },
  {
    version: '1.13.0',
    title: 'Find your way in the code',
    text: 'Look for a word in the open file, and go from a function to every place that uses it.',
    items: [
      ['search', 'Find in a file', 'Cmd/Ctrl+F marks every match, and Enter walks them.'],
      ['braces', 'Go to a function', 'Press its name to see where it is defined and used.'],
      ['git-merge', 'A smaller merge window', 'The method and the title. The rest is one press away.'],
      ['bell', 'What’s new, beside your tabs', 'A dot marks a version you have not read about.'],
      ['file-check', 'A clear file tree', 'The scrollbar no longer covers the icons of changed files.'],
    ],
  },
  {
    version: '1.12.0',
    title: 'Everything in one place',
    text: 'A repository’s code, its pull requests and every review you open are tabs now.',
    film: 'tabs',
    field: 'blue',
    items: [
      ['panel-top', 'Tabs', 'Each one stays where you left it. On top, or on the side.'],
      ['arrow-left', 'Back', 'One arrow takes you where you came from, and says where that is.'],
      ['code', 'Browse the code', 'Files, folders, branches and READMEs, beside your reviews.'],
      ['search', 'Search the code', 'One box finds files by name and words inside them.'],
      ['circle-check', 'What it waits for', 'Every state of a pull request, with what settles it.'],
      ['palette', 'Nine themes', 'Five are new, with four new sets of code colors.'],
      ['folder', 'File icons', 'Files and folders show what they are. Pick one of three sets.'],
      ['notebook-pen', 'Easier notes', 'Open, Resolved and All, and one button copies them for any AI.'],
    ],
  },
  {
    version: '1.11.2',
    title: 'Descriptions are back',
    items: [['', 'Description', 'It shows again on GitHub’s new pull request page.']],
  },
  {
    version: '1.11.1',
    title: 'Skip the first steps',
    items: [['', 'Get started', 'Skip closes it for good. The circle beside a step marks it as done.']],
  },
  {
    version: '1.11.0',
    title: 'Always one press away',
    text: 'A clear start, your AI in every review, and a filter for your language.',
    film: 'filter',
    field: 'yellow',
    items: [
      ['plug', 'Ask your AI', 'MCP in Settings connects it.'],
      ['panel-top', 'What’s new', 'Press the PR Sift icon in your browser: it is above the settings.'],
      ['hand', 'A welcome', 'Six short steps with films. It opens once, and waits in Settings.'],
      ['braces', 'Filters for your language', 'One-click examples for JavaScript, Python, PHP, Go and Java.'],
      ['settings-2', 'Tidier settings', 'Five groups down the side, with nothing repeated.'],
      ['palette', 'Our own look', 'PR Sift’s theme is the default now. One you picked stays.'],
    ],
  },
  {
    version: '1.10.1',
    title: 'Calmer boxes in the tree',
    items: [['', 'Viewed boxes', 'Smaller and grey, so file names stand out and not the boxes.']],
  },
  {
    version: '1.10.0',
    title: 'All your pull requests in one list',
    text: 'PR Sift now opens on GitHub’s pull requests pages too.',
    film: 'pulls',
    field: 'pink',
    items: [
      ['inbox', 'What waits for you first', 'One repository, or every one, in a single list.'],
      ['list-filter', 'Filter and group', 'By author, label, review, checks, status or repository.'],
      ['list-checks', 'Act on many at once', 'Approve, merge, close or label the ones you tick.'],
      ['download', 'Backup', 'Export your notes, viewed files and settings to one file.'],
    ],
  },
  {
    version: '1.9.0',
    title: 'Pictures, before and after',
    items: [
      ['', 'Images in the review', 'Both versions side by side, with their size. SVG keeps its code.'],
      ['', 'Fewer false alarms', 'New changes shows only when a push changes a file.'],
    ],
  },
  {
    version: '1.8.1',
    title: 'Errors that say how to fix them',
    items: [
      ['', 'Expired tokens', 'PR Sift says so and offers Update token.'],
      ['', 'Keep reading', 'If the token stops working mid-review, your comment stays.'],
    ],
  },
  {
    version: '1.8.0',
    title: 'Talk to your AI about the review',
    text: 'In beta, and off until you turn it on.',
    film: 'ai',
    field: 'blue',
    items: [
      ['plug', 'Any MCP client', 'Claude Code, Codex, Antigravity, Cursor or Copilot CLI.'],
      ['file-check', 'Easy files, marked', 'It can mark files where only an import path changed.'],
      ['undo-2', 'Undo', 'A bar shows what it did and takes it back.'],
      ['git-merge', 'You press Merge', 'It can open the merge window, and only you can merge.'],
    ],
  },
  {
    version: '1.7.3',
    title: 'Works on a slow connection',
    items: [
      ['', 'Clear messages', 'No internet, slow, or GitHub down, with Try again.'],
      ['', 'Nothing missing', 'Parts of a large pull request that fail are asked for again.'],
    ],
  },
  { version: '1.7.2', title: 'No more blank files', items: [['', 'Unified and Split', 'Switching quickly no longer leaves files blank.']] },
  {
    version: '1.7.1',
    title: 'Room for the conflict editor',
    items: [['', 'Resolve conflicts', 'It opens GitHub’s editor without PR Sift on top.']],
  },
  {
    version: '1.7.0',
    title: 'Every state, in plain sight',
    text: 'You always know why a pull request can or can’t merge.',
    items: [
      ['circle-dot', 'Merge status', 'Conflicts, failing checks, approvals and more, next to Open.'],
      ['arrow-right', 'The next step', 'One bar with the action GitHub wants from you.'],
      ['refresh-cw', 'Always current', 'The state updates by itself after a push.'],
      ['pin', 'Buttons that stay', 'Approve and Merge keep their place, with a short reason.'],
    ],
  },
  {
    version: '1.6.6',
    title: 'Hide with Shift-click',
    items: [['', 'Folders and saved filters', 'Shift-click hides them, so a touchpad is enough.']],
  },
  {
    version: '1.6.5',
    title: 'A steadier file tree',
    items: [
      ['', 'All folders', 'The header stays at the top while the tree scrolls.'],
      ['', 'Open from the start', 'Every folder starts open, like GitHub’s.'],
    ],
  },
  {
    version: '1.6.4',
    title: 'Merge turns on by itself',
    items: [
      ['', 'No reload', 'Merge follows GitHub’s own button after checks or an approval.'],
      ['', 'Honest count', 'The viewed count follows the filters you use.'],
    ],
  },
  { version: '1.6.3', title: 'A quieter filter', items: [['', 'Changed', 'It looks selected only when it is.']] },
  {
    version: '1.6.2',
    title: 'Find reaches every file',
    items: [['', 'Find in page', 'A collapsed file opens when a match is inside it.']],
  },
  {
    version: '1.6.1',
    title: 'Find in page, inside the review',
    items: [
      ['', 'Ctrl+F or Cmd+F', 'It searches the review, not the page behind it.'],
      ['', 'Calm marking', 'A viewed file fades while the next ones glide up.'],
    ],
  },
  {
    version: '1.6.0',
    title: 'Know what a push changed',
    film: 'push',
    field: 'purple',
    items: [
      ['bell', 'New changes', 'A bar says what changed, who pushed and when.'],
      ['history', 'Changed since last view', 'Files you had finished come back with a label.'],
      ['a-large-small', 'Bigger or smaller', 'Interface size and code size, each on its own.'],
      ['undo-2', 'Undo a mark', 'Cmd or Ctrl+Z, on any keyboard language.'],
    ],
  },
  {
    version: '1.5.1',
    title: 'Faster to open',
    items: [
      ['', 'A head start', 'The files load while GitHub’s page is still loading.'],
      ['', 'Half the size', 'The script on GitHub’s pages is much lighter.'],
    ],
  },
  {
    version: '1.5.0',
    title: 'Pick your colors',
    items: [
      ['palette', 'Five themes', 'GitHub, PR Sift, Minimal, Soft and Mono.'],
      ['highlighter', 'Seven code colors', 'From GitHub to Tokyo Night, each light and dark.'],
      ['git-commit-horizontal', 'One commit at a time', 'Pick a commit, or a range, from the commits menu.'],
      ['zap', 'Quick filters', 'Tests, docs, translations, config and AI files.'],
    ],
  },
  {
    version: '1.4.0',
    title: 'Hide a folder for good',
    items: [
      ['', 'Hidden folders', 'Hide one once and it stays hidden everywhere.'],
      ['', 'Merge without AI', 'AI co-authors stay out of the commit message.'],
    ],
  },
  {
    version: '1.3.0',
    title: 'Every language in color',
    items: [['', 'Code colors', 'They match GitHub’s, for every language in the diff.']],
  },
  {
    version: '1.2.1',
    title: 'Settings open where they should',
    items: [
      ['', 'Add a token', 'It opens the settings page instead of a blank tab.'],
      ['', 'Merged, closed or draft', 'The state updates by itself while you review.'],
    ],
  },
  {
    version: '1.2.0',
    title: 'The whole review in one place',
    film: 'merge',
    field: 'green',
    items: [
      ['bookmark', 'Saved filters', 'Keep the types and folders you picked, by name.'],
      ['message-square', 'Comments in the code', 'GitHub’s threads show under their lines.'],
      ['git-merge', 'Approve and merge', 'Both without leaving the review.'],
      ['code', 'Open source', 'PR Sift is now under the MIT license.'],
    ],
  },
  {
    version: '1.1.0',
    title: 'See around the change',
    items: [
      ['', 'Hidden lines', 'Show more above and below, 20 at a time.'],
      ['', 'Viewed menu', 'Bring back one file, or all of them.'],
    ],
  },
  {
    version: '1.0.1',
    title: 'Folders open on their arrow',
    items: [['', 'The arrow', 'It opens the folder instead of marking it as viewed.']],
  },
  {
    version: '1.0.0',
    title: 'Hello, PR Sift',
    text: 'The first release.',
    items: [
      ['folder', 'Filters and folders', 'Only the files you want to read.'],
      ['notebook-pen', 'Private notes', 'On one line or many. Copy them for your AI.'],
      ['square-check', 'Viewed marks', 'They follow the content, so changed files come back.'],
      ['search', 'Search', 'The tree opens to the files that match.'],
    ],
  },
]

// What's new. The first one is the story that plays as you scroll (story.mjs), with `also` listed under it. The older ones are
// told with films, each on its colour.
export const STORIES = [
  {
    version: '1.15.0',
    title: 'Everything in one place',
    // What a smaller version brought since, over the small things.
    since: {
      version: '1.13 to 1.15',
      items: [
        ['Tabs for files', 'Double-click a file to keep its tab. Alt+1 to Alt+9 move between them.'],
        ['Two sides', 'Drag a tab, right-click it, or press the split button.'],
        ['Show differences', 'Under two files, it colors the lines that are not the same.'],
        ['Lighter on long files', 'Only the lines near your screen are drawn in full.'],
        ['Search a review', 'The same box finds words in the changes, in viewed and hidden files too.'],
        ['Nothing missed in silence', 'When a file could not be searched, it is named.'],
        ['Find in a file', 'Cmd/Ctrl+F marks every match, and Enter walks them.'],
        ['Go to a function', 'Press its name to see where it is defined and used.'],
        ['A smaller merge window', 'The method and the title. The rest is one press away.'],
        ['What’s new, beside your tabs', 'A dot marks a version you have not read about.'],
        ['A clear file tree', 'The scrollbar no longer covers the icons of changed files.'],
      ],
    },
    also: [
      ['Back', 'One arrow takes you where you came from.'],
      ['Open in Code', 'See the whole file, right from a review.'],
      ['READMEs', 'They read as they do on GitHub.'],
      ['File icons', 'Soft, Material or Plain.'],
      ['Hide viewed', 'A switch now, always in the same place.'],
      ['Copy prompt', 'One button hands your open notes to any AI.'],
    ],
  },
  {
    version: '1.11.0',
    title: 'Always one press away',
    lead: 'Your AI in every review, and a filter for your language.',
    scenes: [
      {
        film: 'ai',
        field: 'blue',
        assistants: true,
        title: 'Your AI, in the review',
        text: 'MCP in Settings connects your AI once, then ask what changed or let it mark the easy files. One press undoes it. In beta, and off until you turn it on.',
        where: 'Settings › MCP › Connect your AI',
      },
      {
        film: 'filter',
        field: 'yellow',
        title: 'Filters for your language',
        text: 'JavaScript, Python, PHP, Go and Java are ready to add with one press. Yours becomes a button in the review.',
        where: 'Settings › Filters',
      },
    ],
  },
  {
    version: '1.10.0',
    title: 'All your pull requests in one list',
    lead: 'PR Sift now opens on GitHub’s pull requests pages too.',
    scenes: [
      {
        film: 'pulls',
        field: 'pink',
        url: 'pulls',
        title: 'What waits for you comes first',
        text: 'One repository, or every one, in a single list. Click a label to filter. Open one, and the next is a press away.',
        where: 'The PR Sift button on GitHub’s pull requests page',
      },
      {
        film: 'list',
        field: 'purple',
        url: 'pulls',
        title: 'Finish several at once',
        text: 'Tick a few, then approve, label, merge or close them together.',
        where: 'The boxes at the start of each row',
      },
    ],
  },
  {
    version: '1.9.0',
    title: 'Pictures, before and after',
    scenes: [
      {
        film: 'img',
        field: 'sand',
        title: 'See what changed in a picture',
        text: 'Both versions side by side, with their size.',
        where: 'Any picture in a pull request',
      },
    ],
  },
]

// Three older versions under What's new on the home page, each on a colour with a still.
export const EARLIER = [
  { version: '1.11.0', still: 'filter', field: 'green' },
  { version: '1.10.0', still: 'pulls', field: 'blue' },
  { version: '1.7.0', still: 'state', field: 'coral' },
]
