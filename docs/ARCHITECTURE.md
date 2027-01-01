# Architecture

PR Sift is a pnpm workspace with one extension, its website and two packages.

```
packages/core        pure TypeScript, no DOM, no chrome.*, no Vue
packages/mcp         the MCP server an assistant runs to reach an open review (Node, stdio and a local WebSocket)
apps/extension       the Chrome extension (Vue 3, Vite, Tailwind 4, shadcn-vue)
apps/site            the static website, deployed to GitHub Pages
tools/capture        Playwright scripts that film the extension on a demo pull request
```

## Dependency rule

`apps/extension` depends on `packages/core`. So does `packages/mcp`, and the two never import
each other. `packages/core` depends on nothing in the repository. Browser APIs are
only touched in `apps/extension/src/lib/extension.ts` (storage), `apps/extension/src/lib/updates.ts` (version and
updates) and `apps/extension/src/background` (network), so everything else can be tested without a browser.

## packages/core

| Module         | Responsibility                                                        |
| -------------- | --------------------------------------------------------------------- |
| `attention`    | Places in a change worth a look, found by pattern                     |
| `bridge`       | The messages the MCP server and the extension exchange                |
| `changeKinds`  | Whether a file's whole change is import paths, whitespace, comments…  |
| `codeBrowse`   | A repository's code: page addresses, the tree as rows, matching lines |
| `changelog`    | Read `CHANGELOG.md` into versions, kinds, titles and text             |
| `comments`     | Group GitHub review comments into threads; relative times             |
| `diff`         | Parse GitHub patches into rows; build split rows; hash file content   |
| `tree`         | Build the folder tree and collect files below a node                  |
| `scopes`       | Smart filters: categories, repeated folders, folder grouping          |
| `extensions`   | File type chips, including compound suffixes such as `.blade.php`     |
| `fileQuery`    | Find files by path, type, status, size or what changed                |
| `glob`         | Path patterns used by hidden-file rules                               |
| `imports`      | Read import statements out of a diff, per language                    |
| `merge`        | Squash commit messages and the co-authors kept or left out            |
| `notes`        | Note anchors, the prompt exported to an assistant, GitHub line URLs   |
| `overview`     | Pull request state, author and branches from GitHub's page data       |
| `pulls`        | Pull request lists: status, sections, groups, filters, row wording    |
| `range`        | Multi-line note ranges                                                |
| `reviews`      | Each reviewer's latest verdict, approvals and your own review         |
| `savedFilters` | Saved filter examples and the clean-up applied before they are stored |
| `symbols`      | Functions and classes in a file: definitions, imports and uses        |
| `testing`      | Fixtures shared by tests (`@pr-sift/core/testing`)                    |

## apps/extension

- `content/` mounts the app inside a shadow root on `github.com` (`main.ts`, `App.vue`). Its button opens the review on a
  pull request, and the code on a repository's front page, folders and files.
  `early.ts` is a tiny script that runs at `document_start`. It hears Back and Forward before GitHub's own scripts do (see
  "Moving between tabs"), and on a pull request, when the review opens by itself, it starts the `.diff` download while
  GitHub's page is still loading.
- `features/nav` is the frame around everything: the tabs, on top or on the side, and the buttons beside them. See "Moving
  between tabs" below.
- `features/diff/highlighter.ts` (highlight.js with every language) is built on its own as `dist/highlighter.js`. It is
  not part of the script that runs on every GitHub page: the first diff or quote that needs colours asks the service
  worker to inject it (`chrome.scripting`) into the extension's isolated world on that page.
- `features/icons` draws the file and folder icons. `names.ts` says which icon a name gets, and `tools/icons/build.mjs` writes
  `drawings.json` from the two icon sets: run it after adding a kind. They are built as `dist/icons.js` and injected the first
  time a tree shows, as the highlighter is (`lib/injected.ts`). Until then a row keeps an empty space of the same size.
- `background/` is the service worker that talks to the GitHub API, reads cross-origin text and puts a dot on
  the toolbar icon while an update is ready or brought something new. On a new install it opens the welcome and adds PR Sift to the
  GitHub tabs that are already open, because Chrome only does so for pages opened later. Nothing opens by itself after that.
  `toolbar.ts` is a press on the toolbar icon, which has no menu: it always opens the settings.
- `options/` is the settings page around `features/settings/SettingsForm.vue`, which the review shows too. The page adds its
  own look (`settingsPage.css`) and keeps PR Sift's own colours whatever theme is picked. `welcome/` and `whats-new/` are
  the same around `features/welcome` and `features/news/NewsPage.vue`. `vite.pages.config.ts` builds the three together.
  They share `lib/ownPage.css`, `components/OwnPageTop.vue` and the clips, and the review asks the service worker to open them (`openPage` in `lib/extension.ts`).
- `features/` holds one folder per feature. A feature owns its components, state (`use*.ts`) and tests:
  `diff`, `tree`, `filters`, `notes`, `review`, `code`, `quick-merge`, `appearance`, `updates`, `settings`, `assistant`,
  `launcher`, `start`, `welcome`, `story`, `news`, `pulls`, `nav`.
- `features/code` reads a repository in the review's own view: the same filters and search over every file, one file or a
  whole folder at a time. See "Browsing code" below.
- `features/launcher` is the PR Sift button on GitHub's page. Its colours are its own, in `launcher.css`, so a theme never
  changes it. Only two things are said above it, each in a card: where to press after the install, and what an update brought.
  It shows no text under the pointer.
- `features/welcome` is what a new user sees right after the install: seven steps (`steps.ts`). Five have a clip whose lines
  light up as it plays, the code step plays on real screens (`CodePlay.vue`), and the last one is the themes to press. Back and
  Next stay in one bar at the bottom, and the color of a step spreads from the button that was pressed. A press saves at once:
  the theme, the code colors, or a ready filter for a language.
- `features/story` tells what PR Sift does on real screens of it, on What's new and in the welcome. `scenes.json` holds the
  screens as the review's own markup, with the place of everything that is pressed on them. It has no color: `LiveWindow.vue`
  puts on it any theme, light or dark. `play.ts` says what there is to see at a time, `PlayedWindow.vue` moves the pointer by
  it (with `carry`, also the tab it holds), and `ScrollStory.vue` takes the time from the page's scroll. The words and the order are in `features/news/everything.ts`.
  `ThemeNames.vue` is the themes by their names. Take the screens again when the review's look changes.
- `media/clips`, at the top of the repository, holds the short films of the real review, one for light and one for dark. They
  are not in the package: `lib/clips.ts` plays them from GitHub at one commit (`CLIPS_AT`), so an older version keeps the films
  that match it. To change one, commit the file, then set `CLIPS_AT` to that commit. `CLIP_FIELD` has the colour each one
  stands on, which is in the film too. `assets/stills` has one picture of each in the package, for when GitHub can't be
  reached. `components/ClipStage.vue` plays them: only the one on screen, and none by itself for people who asked for less
  motion.
- `features/start` remembers whether PR Sift was ever opened, under the `start` key. Only a new install sets `fresh`. Until the
  first press, a card beside the button says where to press or where to go (`guided`), with a picture from
  `features/launcher/GuideArt.vue`. The first review then shows `GetStarted.vue` in a corner: the five steps of `steps.ts`. A step
  points at the element marked `data-guide` with its id, or opens the settings that do it, and `useReviewSteps` ticks it when the
  review sees it done. No step may leave a person stuck: `prepareStep` in `ReviewPanel.vue` first brings back the files that a
  filter or Hide viewed took away, `folderToHide` in core picks a folder that never holds every file, a plain click on the marked
  folder is enough, and a step with nothing to try it on says so and ticks itself. Put away, the list waits in the top bar (`StartButton.vue`) for the first few reviews.
- `features/news` says what an update brought. Add an entry to `NEWS` in `news.ts` with the version that brings it, a name of
  two or three words and where to try it, and a drawing in `NewsArt.vue`. The button, the top bar, the toolbar icon
  and the What's new page read the same list, and `newsFrom` (the version a person started from) keeps it silent for a new
  install. Its card comes up once (`newsShown`), and the mark stays until it is read (`newsSeen`). Leave fixes out.
  The dot on What's new in the tabs' bar also marks a version with no entry (`newsVersion` is the last one read).
  Whoever comes from a version older than the welcome (`background/welcome.ts`) gets that once instead of the card: a tab behind
  the first pull request page they look at (`welcomeDue`). A version worth showing to everyone sets `SHOWN_SINCE` there, and
  What's new opens once the same way.
  `NewsPage.vue` has two tabs. What's new is the newest version as a story (see `features/story`), then the small
  things and the earlier versions (`stories.ts`), each with a page of clips at its own address.
  Changelog (`releases.ts`) has every version of `CHANGELOG.md` in a few words, and a test fails when one is missing.
- `features/quick-merge` puts a "Merge without AI" button next to GitHub's own merge button on the Conversation page. It
  lives in a small shadow root of its own beside the merge box and is moved back when GitHub re-renders the box.
- `features/pulls` is the pull request list on `github.com/<owner>/<repo>/pulls` and `github.com/pulls`. Nothing is asked of
  GitHub until it opens (or the pointer rests on the PR Sift button). `usePulls` sends two GraphQL requests side by side:
  the rows, and their checks and merge state, which GitHub is slower to work out. Rows show as soon as the first answers.
  The last five lists are kept in `chrome.storage.session`. A row opens the review in a tab of its own, and long lists
  are drawn in turns while the page is idle. `labels.ts` and `LabelPicker.vue` change labels, for one row or every
  ticked one: the row changes at once and goes back if GitHub refuses.
- `features/settings` is the settings form. The options page shows it, and `SettingsDialog.vue` shows it in a window
  over PR Sift. Both take their shapes from `settings.css`; `options/settingsPage.css` only gives the page more room. Every change is saved as it is made; text is saved after a short pause.
  `lib/backup.ts` exports and imports notes, viewed marks and settings. It picks keys by name, so a new stored key that a
  person would miss has to be added there. The token and the assistant's key are secrets and never leave.
- `components/Hints.vue` shows the `title` of any icon button as one tooltip, for the whole of PR Sift. An icon only needs
  its `title`.
- `components/ui/` is generated by the shadcn-vue CLI. Do not hand-edit it except for the documented portal patch.
- `lib/` is shared infrastructure: storage, settings, the portal target, keyboard isolation, shared types.
- `lib/net.ts` reads every GitHub answer, in the worker and in the page. It gives up after 25 seconds of silence, because
  Chrome stops a worker whose fetch waits 30, and throws a `ConnectionError` that says why. `useConnection` turns that
  into the slow and offline messages and the automatic retries.

## packages/mcp

An assistant such as Claude Code starts `pr-sift-mcp` and talks to it over stdio. The server holds no pull request data of
its own: it asks the open review and does the counting, searching and classifying with `packages/core`.

```
assistant ── stdio ── pr-sift-mcp ── ws://127.0.0.1 ── service worker ── port ── open review
```

- Each assistant session runs its own server on the first free port of `BRIDGE_PORTS`. `background/bridge.ts` looks at all
  of them, only while a review is open with **Connect an assistant** on. No extra permission is needed.
- The server accepts only connections whose origin is a browser extension, so a web page cannot reach it. The extension
  sends a nonce and expects it signed with the key in `~/.pr-sift/mcp-key`, which it keeps from the first connection on.
  If that file is deleted, turn the setting off and on to pair again.
- `mark_viewed` takes a selection that `list_files` made, with each file's hash, so a push in between cannot mark code
  nobody listed. `features/assistant/useAssistant.ts` holds everything an assistant can do; none of it calls GitHub.
  `McpButton.vue` and the MCP settings read whether one is connected from `useAssistantStatus.ts`.
- A change kind is only given when every changed line fits it and the patch is complete.

Build it with `pnpm --filter pr-sift-mcp build` and try it with
`claude mcp add pr-sift -- node <repo>/packages/mcp/dist/pr-sift-mcp.mjs`.

## Data flow

1. `usePullRequest` loads the pull request (`.diff` through the page session, the API as a fallback). The same page
   gives the author, branches, state and description. The last four pull requests are kept in
   `chrome.storage.session` (memory only, cleared when Chrome closes), so opening one again shows it at once while a
   fresh copy loads; if the fresh copy differs, the review offers a refresh. Hovering the PR Sift button starts the
   load early. With a token, `fetchConversation` reads comment threads, the
   conversation, reviews and merge readiness from the API.
2. `useFileFilter` derives the visible files from filters, hidden rules and viewed marks.
3. `FileList` renders cards progressively; `DiffTable` renders rows and notes.
4. Settings, viewed marks and notes are stored in `chrome.storage.local`. Open reviews listen for storage changes.

## Moving between tabs

1. `views.ts` says what a tab shows (the code at a place, the list, one review), its key, and the address GitHub has for it.
   `baseAt` reads the page GitHub shows, which decides the repository and the first tab.
2. `useNavigation` does every move. Each adds an entry to the browser's history with GitHub's own address, holding the view
   and how many entries lie between it and GitHub's page. GitHub's page itself never moves: closing goes back that many
   entries, and a reload lands on GitHub's own page for the address.
3. GitHub's scripts would load a page nobody sees on every Back, so moves between PR Sift's entries are stopped before they
   hear of them. A window calls its listeners in the order they were added, which is why `early.js` runs on every page.
4. `Shell.vue` keeps the code, the list and the last four reviews mounted and hides them, so a tab comes back as it was left.
   A hidden one gets `active: false` and stops polling, listening to keys and talking to an assistant.
5. The open reviews are in `sessionStorage`, so they last through reloads for as long as the browser tab.
6. The column with the files is one for all tabs. `createPane` in `pane.ts` holds its width and whether it is hidden. With the
   tabs on top each page draws it beside itself (`SidePane`). With the tabs on the side, `SideBar` gives it a place in its own
   column, and `SidePane` and the pull request list teleport into it.
7. `useSplit` says which two reviews share the page; the one pressed last is the view, so the address and the keys follow it. Both
   panels stay where they are in the page and only get a column, since a panel that moves loses its scroll. Moving the line
   changes that one style and renders nothing. `halves.ts`, `SplitLine.vue` and `SplitDrop.vue` (dragging a tab, the line, the
   grey half) know nothing about reviews.

The greys that themes start from stand once at the top of `content/themes.css`. A theme adds its own tones, ink, status colours,
corners and fonts, and `--edge`, the line round a grey thing, which only PR Sift draws. `components/controls.ts` holds the shapes
that the review, the code and the list share.

## Searching a review

`useDiffSearch` finds names and words in the patches that are already here, so GitHub is asked nothing. That is the added and deleted
lines and those around them, not the rest of a file. The box over the files looks in every file: viewed ones too, and those that a filter
hides stand apart under their own heading. Files whose text GitHub did not send (`PrFile.unread`: binary, or too large for the API)
are counted and named, so "No results" never hides them. `FindBar` walks the files on the page, and says beside it when the words are in others. `DiffTable` marks the matches it gets through `foundKey`; which one is walked to
is kept apart from them, so a step draws two files again and not all of them. `useFindKeys` holds the keys that the review and
the code share.

## Browsing code

1. `source.ts` lists every file with the git trees API, in three requests side by side. GitHub cuts the list at 100,000
   entries or 7 MB; then each folder is asked for by itself. A branch name can hold slashes, so the address is split by the
   branches that exist. Without a token, or for a repository the token can't see, the list comes from the page's own
   session, as GitHub's "Go to file" does.
2. The files become `PrFile`s with the status `unchanged`, so `useFileFilter` and `buildTree` work as they are. `CodeFilter` puts
   the filters in one menu. The rules that hide files belong to a review and are left out.
3. `RepoTree` draws only the rows on screen, and `CodeStack` adds and reads cards as they come near, so 50,000 files stay
   quick. Contents are read at the branch's commit and kept while the tab is open.
4. One box searches both. File names match as you type. `useCodeSearch` asks GitHub's code search which files hold the words,
   then finds the lines in the files. GitHub searches the default branch only, files under 384 KB, ten times a minute. The
   open file is searched here, without GitHub, and its matches come first.
5. `MarkdownView` shows a Markdown file as GitHub's API renders it, or as GitHub's own file page holds it when there is no
   token. `markdown.ts` makes its links and pictures whole and cleans the HTML again before it is shown.
6. `FindBar` in the file's header walks the matches in the open file, or the uses of a function. Cmd/Ctrl+F opens it, and a
   second press in the box is left to the browser.
7. A press on a function or a class opens `UsesCard`. `useUses` asks the code search which files hold the name, and
   `symbols.ts` in core reads each one: it blanks out comments and strings, then tells definitions, imports and uses apart by
   how each family of languages writes them. There is no compiler behind it, so two functions with one name are found
   together. To support a language, add its extension to `FAMILIES` and a case to `symbols.test.ts`. A jump adds a step to the
   history; walking from use to use replaces it.
8. `useFileTabs` holds what is open, for each repository, in the browser tab's session storage. At most one tab is not kept,
   and it follows what is on screen, so Back and Forward need nothing of their own.
9. The code is one half or two, and each is a `CodePane` with its own tabs, find bar and way back. The one pressed last is in
   use: the address, the keys and the sidebar follow it. `SplitLine` and `useTabDrag` in `features/nav` know nothing about code.
   While the line moves only the area's columns change, so nothing inside the halves renders.
10. `CodeLines` draws blocks of 100 lines. A block is bare text until it is near the screen, which the browser can still search
    and copy, and then gets its colours and names. `colours.ts` keeps the colours of the last files. `compare.ts` finds what
    differs by lines that stand once, as `git diff --patience` does, so two long files do not hold the page up.

It opens from the button only, never by itself, and nothing is read before the pointer is on the button.

## Why a shadow root

GitHub's CSS must not leak into the interface and ours must not leak out. Tailwind's `@property` rules are registered
on the document. Overlays teleport into a dedicated container inside the shadow root (`portalTargetKey`), never into
the element Vue patches.
