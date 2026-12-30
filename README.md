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
off the ones you have, and see only what is left. Then approve and merge from the same screen. Open source, no account.

## What it does

### Hide the noise

Tick a folder such as `tests/` or `lang/` and its files leave the list. Shift-click a file type or a folder to hide it on
every pull request. The ring shows how much is left.

<img src="media/product-hunt/2-hide-the-noise.jpg" alt="A 214-file pull request cut down to 12 files, with tests, translations, docs and lock files hidden" />

### Ask your AI on the side (beta)

Connect Claude Code, Codex, Cursor, Copilot CLI, Antigravity or any other MCP client to the pull request you have open,
from **Settings › MCP**. Then ask:

- _"Mark every file where only an import path changed as viewed."_
- _"What changed here, and which files changed most?"_
- _"Which file should I read first?"_

It marks the files in one go and Undo puts them back. It can never comment, approve or merge. It can open the merge
window, but only you press Merge.

<img src="media/product-hunt/3-ask-your-ai.jpg" alt="An AI chat beside the review. It hid 160 files where only an import path changed and left 12 to read" />

### Read only what changed after a push

New commits after your review? A bar counts what changed. Refresh, and only those files come back, labelled **Changed
since last view**. What you already read stays read.

<img src="media/product-hunt/4-new-commits.jpg" alt="Three files labelled Changed since last view after two new commits, and 209 files still viewed" />

### All your pull requests in one list

Press **PR Sift** on GitHub's pull requests page, for one repository or all of them. The ones waiting for your review
come first. Click a label, author or status to filter. Tick a few to approve, label, merge or close them together. Open
one and its review is right there.

<img src="media/videos/pull-list.gif" alt="Filtering a pull request list by label, labelling and approving two at once, then opening one in PR Sift" />

### Comment on the exact line

Write private notes on any lines while you review. They stay in your browser until you post one to GitHub, or copy them
all as one prompt for your AI to fix.

<img src="media/product-hunt/6-comment.jpg" alt="Writing a private note on lines 20 to 22 of a diff" />

### Merge without AI co-authors

Approve, then squash and merge from the review. Claude, ChatGPT, Gemini, Copilot and other AI tools start unchecked, so
they stay out of your history unless you keep them.

<img src="media/product-hunt/7-merge.jpg" alt="The squash and merge window with Claude and Codex unchecked as co-authors" />

### Make it look like your editor

Twelve themes, from GitHub's own look to Catppuccin, Gruvbox, Nord, Rosé Pine and Tokyo Night, in light, dark or your system's
mode. Pick other code colors if you like, and the file icons you know from your editor.

<img src="media/product-hunt/5-themes.jpg" alt="The same file in the five themes, light and dark, each with a different code color scheme" />

### And more

- 💬 GitHub comment threads under their lines, and the conversation above the files
- 🪟 Unified or split diffs, for every file or just one
- 📋 Copy a file's name, path, diff or added lines
- 📄 The pull request description one click away
- 🔀 One commit or a range of commits, picked from the title
- 🔖 Saved filters as buttons beside the file types
- ⚙️ Settings in a floating sheet: the gear opens it right where you need it
- ⚡ Pull requests and the list that open straight in PR Sift, if you want
- 💾 A backup of your notes, viewed files and settings, to a file and back
- 🔎 Interface size and code size, each on its own

See them all on the [website](https://pr-sift.haythamasalama.me/).

## 🧩 Install from Chrome

Add PR Sift from the [Chrome Web Store](https://chromewebstore.google.com/detail/pr-sift/kdbgdnoafohnnojmoaaabdomgfigdhln),
then open any pull request on github.com and press **PR Sift** at the bottom right. It works in Chrome and Chromium
browsers such as Edge, Brave, Arc, Dia, Opera and Vivaldi.

## Connect GitHub (optional)

Filtering, viewed files and notes work without a token. To approve, comment, post notes, merge and see your pull request lists, open
Settings › General and press **Create a token**. GitHub opens a classic token named PR Sift with the `repo` scope checked.
Create it and paste it back in PR Sift.

## Privacy

Your code stays in your browser. PR Sift talks only to GitHub, stores filters, viewed marks and notes locally, and has
no server, account or analytics. A GitHub token is optional. Details in [PRIVACY.md](PRIVACY.md).

## Contributing

How it works is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and how to help is in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE): free and open source. Use it, change it and share it. Not affiliated with GitHub.

Copyright © 2026 [Haytham A. Salama](https://haythamasalama.me/).
