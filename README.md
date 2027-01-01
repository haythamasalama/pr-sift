<p align="center">
  <img src="apps/extension/icons/logo.svg" alt="" width="72" />
</p>

<h1 align="center">PR Sift</h1>

<p align="center"><strong>Review big GitHub pull requests without the noise.</strong></p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/pr-sift/kdbgdnoafohnnojmoaaabdomgfigdhln"><strong>🧩 Add to Chrome, it’s free</strong></a> ·
  <a href="https://pr-sift.haythamasalama.me/">🌐 Website</a> ·
  <a href="docs/USAGE.md">📖 Guide</a> ·
  <a href="CHANGELOG.md">📝 Changelog</a>
</p>

<p align="center">
  <a href="https://github.com/haythamasalama/pr-sift/actions/workflows/ci.yml"><img src="https://github.com/haythamasalama/pr-sift/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/haythamasalama/pr-sift/releases/latest"><img src="https://img.shields.io/github/v/release/haythamasalama/pr-sift?label=version&color=black" alt="Latest version" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-black.svg" alt="MIT license" /></a>
</p>

<img src="media/product-hunt/1-see-what-matters.jpg" alt="AI writes a lot. See what matters. Hundreds of file names pour into a funnel and three files come out" />

PR Sift is a free Chrome extension for reviewing big GitHub pull requests. Hide the files you don't need to read, tick
off the ones you have, and see only what is left. Then approve and merge from the same screen. Read any repository's code
in the same view. Open source, no account.

## What it does

### Hide the noise

Tick a folder such as `tests/` or `lang/` and its files leave the list. Shift-click a file type or a folder to hide it on
every pull request. The ring beside Approve shows how much is left.

<img src="media/readme/hide.jpg" alt="A review with tests, translations and docs hidden: 195 changed files, 12 to read" />

### Read any repository's code

Press **PR Sift** on a repository to browse its files and folders. One search box finds files by name and words inside
them. Switch branches, read a README as GitHub shows it, and open any file of a review whole.

<img src="media/readme/code.jpg" alt="A repository's code in PR Sift, with a search for the word coupon in file names and in the code" />

### Press a function to see where it is used

Press a function or a class for where it is defined and every place that uses it, then press a line to go there. Press
Cmd/Ctrl+F to find words in the open file. An arrow before the tabs takes you back.

<img src="media/readme/function.jpg" alt="A card for the function apply: defined in Cart.php and used 3 times in 2 files" />

### Keep everything open in tabs

The code, the pull requests and every review you open are tabs, on top or on the side. Each stays where you left it.

<img src="media/readme/tabs.jpg" alt="Tabs for the code, the pull requests and two reviews" />

### All your pull requests in one list

Press **PR Sift** on GitHub's pull requests page, for one repository or all of them. The ones waiting for your review
come first. Click a label, author or status to filter. Tick a few to approve, label, merge or close them together.

<img src="media/readme/list.jpg" alt="The pull requests of all repositories in one list, the ones waiting for your review first" />

### Read only what changed after a push

New commits after your review? A button beside Approve counts them. Refresh, and only those files come back, labelled
**Changed since last view**. What you already read stays read.

<img src="media/readme/push.jpg" alt="A Refresh button for 2 new commits, which changed two files you had viewed" />

### Comment on the exact line

Write private notes on any lines while you review. They stay in your browser until you post one to GitHub, or copy them
all as one prompt for your AI to fix.

<img src="media/readme/note.jpg" alt="Writing a private note under line 10 of a diff" />

### Approve and merge without AI co-authors

The state under the title says what a pull request waits for, such as a failing check or a conflict. Press it to settle that.
Then approve, and merge from a small window. Claude, ChatGPT, Gemini, Copilot and other AI tools start unchecked, so they
stay out of your history unless you keep them.

<img src="media/readme/merge.jpg" alt="The small Squash and merge window under its button. It says Without Claude" />

### Ask your AI on the side (beta)

Connect Claude Code, Codex, Cursor, Copilot CLI, Antigravity or any other MCP client to the pull request you have open,
from **Settings › MCP**. Then ask:

- _"Mark every file where only an import path changed as viewed."_
- _"What changed here, and which files changed most?"_
- _"Which file should I read first?"_

It marks the files in one go and Undo puts them back. It can never comment, approve or merge. It can open the merge
window, but only you press Merge.

<img src="media/readme/ai.jpg" alt="An AI chat beside the review. It marked 162 files where only an import changed and left 10 to read" />

### Make it look like your editor

Nine themes, from GitHub's own look to Catppuccin, Gruvbox, Rosé Pine and Tokyo Night, in light, dark or your system's
mode. Pick other code colors if you like, and the file icons you know from your editor.

<img src="media/readme/themes.jpg" alt="A review in the Soft theme, beside the menu with the nine themes" />

### And more

- 💬 GitHub comment threads under their lines, and the conversation above the files
- 👥 Who approved a pull request and who asked for changes, and when
- 🪟 Unified or split diffs, for every file or just one
- 📋 Copy a file's name, path, diff or added lines
- 📄 The pull request description one click away
- 🔀 One commit or a range of commits, picked under the title
- 🔖 Saved filters as buttons before the file types
- ⚡ Pull requests and the list that open straight in PR Sift, if you want
- 💾 A backup of your notes, viewed files and settings, to a file and back
- 🔎 Interface size and code size, each on its own
- ✨ What's new beside the tabs, with a dot when a version brings something

See them all on the [website](https://pr-sift.haythamasalama.me/).

## 🧩 Install from Chrome

Add PR Sift from the [Chrome Web Store](https://chromewebstore.google.com/detail/pr-sift/kdbgdnoafohnnojmoaaabdomgfigdhln),
then open any pull request or repository on github.com and press **PR Sift** at the bottom right. It works in Chrome and Chromium
browsers such as Edge, Brave, Arc, Dia, Opera and Vivaldi.

## Connect GitHub (optional)

Filtering, viewed files, notes and reading code work without a token. To approve, comment, post notes, merge, see your pull
request lists and search inside the code, open Settings › General and press **Create a token**. GitHub opens a classic token named PR Sift with the `repo` scope checked.
Create it and paste it back in PR Sift.

## Privacy

Your code stays in your browser. PR Sift talks only to GitHub, stores filters, viewed marks and notes locally, and has
no server, account or analytics. A GitHub token is optional. Details in [PRIVACY.md](PRIVACY.md).

## Contributing

How it works is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and how to help is in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE): free and open source. Use it, change it and share it. Not affiliated with GitHub.

Copyright © 2026 [Haytham A. Salama](https://haythamasalama.me/).
