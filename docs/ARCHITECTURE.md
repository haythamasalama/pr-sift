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
| `testing`      | Fixtures shared by tests (`@pr-sift/core/testing`)                    |

## apps/extension

- `content/` mounts the app inside a shadow root on `github.com` pull request pages (`main.ts`, `App.vue`).
  `early.ts` is a tiny script that runs at `document_start` on pull request pages: when the review opens by itself, it
  starts the `.diff` download while GitHub's page is still loading.
- `features/diff/highlighter.ts` (highlight.js with every language) is built on its own as `dist/highlighter.js`. It is
  not part of the script that runs on every GitHub page: the first diff or quote that needs colours asks the service
  worker to inject it (`chrome.scripting`) into the extension's isolated world on that page.
- `background/` is the service worker that talks to the GitHub API, reads cross-origin text and puts a dot on
  the toolbar icon while an update is ready or brought something new. On a new install it opens the welcome and adds PR Sift to the
  GitHub tabs that are already open, because Chrome only does so for pages opened later. Nothing opens by itself after that.
  `toolbar.ts` is a press on the toolbar icon, which has no menu: it always opens the settings.
- `options/` is the settings page around `features/settings/SettingsForm.vue`, which the review shows too. The page adds its
  own look (`settingsPage.css`) and keeps PR Sift's own colours whatever theme is picked. `welcome/` and `whats-new/` are
  the same around `features/welcome` and `features/news/NewsPage.vue`. `vite.pages.config.ts` builds the three together.
  They share `lib/ownPage.css`, `components/OwnPageTop.vue` and the clips, and the review asks the service worker to open them (`openPage` in `lib/extension.ts`).
- `features/` holds one folder per feature. A feature owns its components, state (`use*.ts`) and tests:
  `diff`, `tree`, `filters`, `notes`, `review`, `quick-merge`, `appearance`, `updates`, `settings`, `assistant`,
  `launcher`, `start`, `welcome`, `news`, `pulls`.
- `features/launcher` is the PR Sift button on GitHub's page. Its colours are its own, in `launcher.css`, so a theme never
  changes it. Only two things are said above it, each in a card: where to press after the install, and what an update brought.
  It shows no text under the pointer.
- `features/welcome` is what a new user sees right after the install: six steps (`steps.ts`), five with a clip whose lines
  light up as it plays, and the last one with the themes to press. Back and Next stay in one bar at the bottom. A press saves
  at once: the theme, the code colors, or a ready filter for a language. `lookSample.html` is the review's own markup, made by
  `tools/capture/look-sample.mjs`; the live theme styles color it, so run that again when the review's look changes.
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
  Whoever comes from a version older than the welcome (`background/welcome.ts`) gets that once instead of the card: a tab behind
  the first pull request page they look at (`welcomeDue`).
  `NewsPage.vue` has two tabs. What's new (`stories.ts`) shows the versions with something to see, a clip for each part.
  Changelog (`releases.ts`) has every version of `CHANGELOG.md` in a few words, and a test fails when one is missing.
- `features/quick-merge` puts a "Merge without AI" button next to GitHub's own merge button on the Conversation page. It
  lives in a small shadow root of its own beside the merge box and is moved back when GitHub re-renders the box.
- `features/pulls` is the pull request list on `github.com/<owner>/<repo>/pulls` and `github.com/pulls`. Nothing is asked of
  GitHub until it opens (or the pointer rests on the PR Sift button). `usePulls` sends two GraphQL requests side by side:
  the rows, and their checks and merge state, which GitHub is slower to work out. Rows show as soon as the first answers.
  The last five lists are kept in `chrome.storage.session`. A row opens `ReviewPanel` on top of the list, without leaving
  GitHub's page, and long lists are drawn in turns while the page is idle. The address bar follows the open pull request:
  `App.vue` keeps the addresses it pushed itself, so Back and Forward close and reopen the review over the same list, and
  a reload lands on GitHub's own page for it. `labels.ts` and `LabelPicker.vue` change labels, for one row or every
  ticked one: the row changes at once and goes back if GitHub refuses.
- `features/settings` is the settings form. The options page shows it, and `SettingsSheet.vue` shows it in a side sheet
  inside the review. Every change is saved as it is made; text is saved after a short pause.
  `lib/backup.ts` exports and imports notes, viewed marks and settings. It picks keys by name, so a new stored key that a
  person would miss has to be added there. The token and the assistant's key are secrets and never leave.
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
2. `useFileFilter` derives the visible files from filters, search, hidden rules and viewed marks.
3. `FileList` renders cards progressively; `DiffTable` renders rows and notes.
4. Settings, viewed marks and notes are stored in `chrome.storage.local`. Open reviews listen for storage changes.

## Why a shadow root

GitHub's CSS must not leak into the interface and ours must not leak out. Tailwind's `@property` rules are registered
on the document. Overlays teleport into a dedicated container inside the shadow root (`portalTargetKey`), never into
the element Vue patches.
