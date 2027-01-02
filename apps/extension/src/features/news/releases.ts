import type { Component } from 'vue'
import {
  ALargeSmall,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  Braces,
  CircleDot,
  Code,
  Columns2,
  Download,
  FileCheck,
  FileDiff,
  Folder,
  GitCommitHorizontal,
  GitMerge,
  Hand,
  Highlighter,
  History,
  Inbox,
  ListChecks,
  ListFilter,
  MessageSquare,
  NotebookPen,
  Palette,
  PanelTop,
  Pin,
  RefreshCw,
  Search,
  Settings2,
  SquareCheck,
  Undo2,
  Zap,
} from '@lucide/vue'
import McpMark from '../../components/McpMark.vue'
import type { ClipId } from '../../lib/clips'

export interface Release {
  version: string
  /** What it is about, in the words of whoever uses it. */
  title: string
  text?: string
  /** A film of it, for the versions worth a look. */
  clip?: ClipId
  /** Three or more get an icon each, and the version gets room. Fewer are a fix or two, and take one row. */
  items: readonly { icon?: Component; name: string; text: string }[]
}

// CHANGELOG.md in short, newest first: every version there has its entry here, and a test keeps it so. The dates are read
// from that file.
export const RELEASES: readonly Release[] = [
  {
    version: '1.15.1',
    title: 'The word that changed',
    items: [
      { name: 'Changed words', text: 'In a line that changed, the words that changed stand out.' },
      { name: 'Long lines', text: 'They wrap in Unified too, so nothing hides off the screen.' },
    ],
  },
  {
    version: '1.15.0',
    title: 'Two at a time',
    text: 'Files are tabs now, and a tab dragged to the side puts two files or two reviews beside each other.',
    items: [
      { icon: PanelTop, name: 'Tabs for files', text: 'Double-click a file to keep its tab. Alt+1 to Alt+9 move between them.' },
      { icon: Columns2, name: 'Two files', text: 'Drag a tab onto a half, right-click it, or press the split button.' },
      { icon: FileDiff, name: 'Show differences', text: 'It colors the lines that are not the same, and both files scroll together.' },
      { icon: GitMerge, name: 'Two reviews', text: 'Each side keeps its own files, Approve and Merge.' },
      { icon: Zap, name: 'Lighter on long files', text: 'Only the lines near your screen are drawn in full.' },
    ],
  },
  {
    version: '1.14.0',
    title: 'Search every change',
    text: 'Look for a word in a pull request, and walk from match to match across its files.',
    items: [
      { icon: Search, name: 'Search a review', text: 'The same box finds words in the changes, in viewed and hidden files too.' },
      { icon: FileCheck, name: 'Nothing missed in silence', text: 'When a file could not be searched, it is named.' },
    ],
  },
  {
    version: '1.13.0',
    title: 'Find your way in the code',
    text: 'Look for a word in the open file, and go from a function to every place that uses it.',
    items: [
      { icon: Search, name: 'Find in a file', text: 'Cmd/Ctrl+F marks every match, and Enter walks them.' },
      { icon: Braces, name: 'Go to a function', text: 'Press its name to see where it is defined and used.' },
      { icon: GitMerge, name: 'A smaller merge window', text: 'The method and the title. The rest is one press away.' },
      { icon: Bell, name: 'What’s new, beside your tabs', text: 'A dot marks a version you have not read about.' },
      { icon: FileCheck, name: 'A clear file tree', text: 'The scrollbar no longer covers the icons of changed files.' },
    ],
  },
  {
    version: '1.12.0',
    title: 'Everything in one place',
    text: 'The code, the pull requests and every review you open, side by side.',
    clip: 'tabs',
    items: [
      { icon: PanelTop, name: 'Tabs', text: 'Each one stays where you left it. On top, or on the side.' },
      { icon: ArrowLeft, name: 'Back', text: 'One arrow takes you where you came from, and says where that is.' },
      { icon: Code, name: 'Browse the code', text: 'Files, folders, branches and READMEs, beside your reviews.' },
      { icon: Search, name: 'Search the code', text: 'One box finds files by name and words inside them.' },
      { icon: CircleDot, name: 'What it waits for', text: 'Every state of a pull request, with what settles it.' },
      { icon: Palette, name: 'Nine themes', text: 'Five are new, with four new sets of code colors.' },
      { icon: Folder, name: 'File icons', text: 'Files and folders show what they are. Pick one of three sets.' },
      { icon: NotebookPen, name: 'Easier notes', text: 'Open, Resolved and All, and one button copies them for any AI.' },
    ],
  },
  {
    version: '1.11.2',
    title: 'Descriptions are back',
    items: [{ name: 'Description', text: 'It shows again on GitHub’s new pull request page.' }],
  },
  {
    version: '1.11.1',
    title: 'Skip the first steps',
    items: [{ name: 'Get started', text: 'Skip closes it for good. The circle beside a step marks it as done.' }],
  },
  {
    version: '1.11.0',
    title: 'Always one press away',
    text: 'A clear start, your AI in every review, and a filter for your language.',
    clip: 'open',
    items: [
      { icon: McpMark, name: 'Ask your AI', text: 'MCP in Settings connects it.' },
      { icon: PanelTop, name: 'What’s new', text: 'Press the PR Sift icon in your browser: it is above the settings.' },
      { icon: Hand, name: 'A welcome', text: 'Six short steps with films. It opens once, and waits in Settings.' },
      { icon: Braces, name: 'Filters for your language', text: 'One-click examples for JavaScript, Python, PHP, Go and Java.' },
      { icon: Settings2, name: 'Tidier settings', text: 'Five groups down the side, with nothing repeated.' },
      { icon: Palette, name: 'Our own look', text: 'PR Sift’s theme is the default now. One you picked stays.' },
    ],
  },
  {
    version: '1.10.1',
    title: 'Calmer boxes in the tree',
    items: [{ name: 'Viewed boxes', text: 'Smaller and grey, so file names stand out and not the boxes.' }],
  },
  {
    version: '1.10.0',
    title: 'All your pull requests in one list',
    text: 'PR Sift now opens on GitHub’s pull requests pages too.',
    clip: 'pull-list',
    items: [
      { icon: Inbox, name: 'What waits for you first', text: 'One repository, or every one, in a single list.' },
      { icon: ListFilter, name: 'Filter and group', text: 'By author, label, review, checks, status or repository.' },
      { icon: ListChecks, name: 'Act on many at once', text: 'Approve, merge, close or label the ones you tick.' },
      { icon: Download, name: 'Backup', text: 'Export your notes, viewed files and settings to one file.' },
    ],
  },
  {
    version: '1.9.0',
    title: 'Pictures, before and after',
    items: [
      { name: 'Images in the review', text: 'Both versions side by side, with their size. SVG keeps its code.' },
      { name: 'Fewer false alarms', text: 'New changes shows only when a push changes a file.' },
    ],
  },
  {
    version: '1.8.1',
    title: 'Errors that say how to fix them',
    items: [
      { name: 'Expired tokens', text: 'PR Sift says so and offers Update token.' },
      { name: 'Keep reading', text: 'If the token stops working mid-review, your comment stays.' },
    ],
  },
  {
    version: '1.8.0',
    title: 'Talk to your AI about the review',
    text: 'In beta, and off until you turn it on.',
    clip: 'ai',
    items: [
      { icon: McpMark, name: 'Any MCP client', text: 'Claude Code, Codex, Antigravity, Cursor or Copilot CLI.' },
      { icon: FileCheck, name: 'Easy files, marked', text: 'It can mark files where only an import path changed.' },
      { icon: Undo2, name: 'Undo', text: 'A bar shows what it did and takes it back.' },
      { icon: GitMerge, name: 'You press Merge', text: 'It can open the merge window, and only you can merge.' },
    ],
  },
  {
    version: '1.7.3',
    title: 'Works on a slow connection',
    items: [
      { name: 'Clear messages', text: 'No internet, slow, or GitHub down, with Try again.' },
      { name: 'Nothing missing', text: 'Parts of a large pull request that fail are asked for again.' },
    ],
  },
  {
    version: '1.7.2',
    title: 'No more blank files',
    items: [{ name: 'Unified and Split', text: 'Switching quickly no longer leaves files blank.' }],
  },
  {
    version: '1.7.1',
    title: 'Room for the conflict editor',
    items: [{ name: 'Resolve conflicts', text: 'It opens GitHub’s editor without PR Sift on top.' }],
  },
  {
    version: '1.7.0',
    title: 'Every state, in plain sight',
    text: 'You always know why a pull request can or can’t merge.',
    items: [
      { icon: CircleDot, name: 'Merge status', text: 'Conflicts, failing checks, approvals and more, next to Open.' },
      { icon: ArrowRight, name: 'The next step', text: 'One bar with the action GitHub wants from you.' },
      { icon: RefreshCw, name: 'Always current', text: 'The state updates by itself after a push.' },
      { icon: Pin, name: 'Buttons that stay', text: 'Approve and Merge keep their place, with a short reason.' },
    ],
  },
  {
    version: '1.6.6',
    title: 'Hide with Shift-click',
    items: [{ name: 'Folders and saved filters', text: 'Shift-click hides them, so a touchpad is enough.' }],
  },
  {
    version: '1.6.5',
    title: 'A steadier file tree',
    items: [
      { name: 'All folders', text: 'The header stays at the top while the tree scrolls.' },
      { name: 'Open from the start', text: 'Every folder starts open, like GitHub’s.' },
    ],
  },
  {
    version: '1.6.4',
    title: 'Merge turns on by itself',
    items: [
      { name: 'No reload', text: 'Merge follows GitHub’s own button after checks or an approval.' },
      { name: 'Honest count', text: 'The viewed count follows the filters you use.' },
    ],
  },
  { version: '1.6.3', title: 'A quieter filter', items: [{ name: 'Changed', text: 'It looks selected only when it is.' }] },
  {
    version: '1.6.2',
    title: 'Find reaches every file',
    items: [{ name: 'Find in page', text: 'A collapsed file opens when a match is inside it.' }],
  },
  {
    version: '1.6.1',
    title: 'Find in page, inside the review',
    items: [
      { name: 'Ctrl+F or Cmd+F', text: 'It searches the review, not the page behind it.' },
      { name: 'Calm marking', text: 'A viewed file fades while the next ones glide up.' },
    ],
  },
  {
    version: '1.6.0',
    title: 'Know what a push changed',
    clip: 'push',
    items: [
      { icon: Bell, name: 'New changes', text: 'A bar says what changed, who pushed and when.' },
      { icon: History, name: 'Changed since last view', text: 'Files you had finished come back with a label.' },
      { icon: ALargeSmall, name: 'Bigger or smaller', text: 'Interface size and code size, each on its own.' },
      { icon: Undo2, name: 'Undo a mark', text: 'Cmd or Ctrl+Z, on any keyboard language.' },
    ],
  },
  {
    version: '1.5.1',
    title: 'Faster to open',
    items: [
      { name: 'A head start', text: 'The files load while GitHub’s page is still loading.' },
      { name: 'Half the size', text: 'The script on GitHub’s pages is much lighter.' },
    ],
  },
  {
    version: '1.5.0',
    title: 'Pick your colors',
    items: [
      { icon: Palette, name: 'Five themes', text: 'PR Sift, GitHub, Minimal, Soft and Mono.' },
      { icon: Highlighter, name: 'Seven code colors', text: 'From GitHub to Tokyo Night, each light and dark.' },
      { icon: GitCommitHorizontal, name: 'One commit at a time', text: 'Pick a commit, or a range, from the commits menu.' },
      { icon: ListFilter, name: 'Quick filters', text: 'Tests, docs, translations, config and AI files.' },
    ],
  },
  {
    version: '1.4.0',
    title: 'Hide a folder for good',
    items: [
      { name: 'Hidden folders', text: 'Hide one once and it stays hidden everywhere.' },
      { name: 'Merge without AI', text: 'AI co-authors stay out of the commit message.' },
    ],
  },
  {
    version: '1.3.0',
    title: 'Every language in color',
    items: [{ name: 'Code colors', text: 'They match GitHub’s, for every language in the diff.' }],
  },
  {
    version: '1.2.1',
    title: 'The state updates by itself',
    items: [{ name: 'Merged, Closed or Draft', text: 'It changes while the review is open, without a reload.' }],
  },
  {
    version: '1.2.0',
    title: 'The whole review in one place',
    items: [
      { icon: Bookmark, name: 'Saved filters', text: 'Keep the types and folders you picked, by name.' },
      { icon: MessageSquare, name: 'Comments in the code', text: 'GitHub’s threads show under their lines.' },
      { icon: GitMerge, name: 'Approve and merge', text: 'Both without leaving the review.' },
      { icon: Code, name: 'Open source', text: 'PR Sift is now under the MIT license.' },
    ],
  },
  {
    version: '1.1.0',
    title: 'See around the change',
    items: [
      { name: 'Hidden lines', text: 'Show more above and below, 20 at a time.' },
      { name: 'Viewed menu', text: 'Bring back one file, or all of them.' },
    ],
  },
  {
    version: '1.0.1',
    title: 'Folders open again',
    items: [{ name: 'The arrow', text: 'It opens the folder instead of marking it as viewed.' }],
  },
  {
    version: '1.0.0',
    title: 'Hello, PR Sift',
    text: 'The first release.',
    clip: 'note',
    items: [
      { icon: Folder, name: 'Filters and folders', text: 'Only the files you want to read.' },
      { icon: NotebookPen, name: 'Private notes', text: 'On one line or many. Copy them for your AI.' },
      { icon: SquareCheck, name: 'Viewed marks', text: 'They follow the content, so changed files come back.' },
      { icon: Search, name: 'Search', text: 'The tree opens to the files that match.' },
    ],
  },
]
