# Chrome Web Store listing

Everything the [developer dashboard](https://chrome.google.com/webstore/devconsole) asks for, ready to paste. The images
are in `media/store/`.

## Before the first upload

1. Register a developer account (one-time fee) and turn on 2-step verification for that Google account.
2. Merge to `main` so the site and the privacy page are live.
3. `pnpm package` and upload `apps/extension/pr-sift-<version>.zip`.

## Store listing tab

**Summary** comes from `description` in `manifest.json` (130 of 132 characters).

**Description**

```text
Review big GitHub pull requests without the noise. PR Sift opens a focused review on top of any pull request, so a 214-file change becomes the 12 files that matter.

All your pull requests in one list
• On GitHub's pull requests pages, PR Sift lists what waits for you first, in one repository or in all of them.
• Filter and group by author, label, review, checks, status or repository.
• Tick a few, then approve, merge, close or label them together.

Write notes. Your AI fixes them.
• Write private notes on any lines while you review. They stay in your browser.
• Copy every open note as one prompt, with file, lines and code, for Claude Code, Codex, Cursor or GitHub Copilot, or open it in Claude or ChatGPT.
• Resolve what got fixed, or post a note to GitHub as a review comment in one click.

Ask your AI about the review (beta)
• Connect Claude Code, Codex, Cursor, Copilot CLI or any other MCP client to the pull request you have open.
• Ask what changed, or let it mark the easy files as viewed. One press undoes it.
• It is off until you turn it on, and it can never comment, approve or merge.

Merge without AI co-authors
• Approve, request changes and merge from the review, with the merge method you choose.
• When you squash, Claude, ChatGPT, Gemini, Copilot and other AI tools start unchecked, so they stay out of your history unless you keep them.
• The people you uncheck stay unchecked next time.

Show only the files you want
• Click a file type or a change to see only those files. Shift-click hides it on every pull request.
• Open or close whole folders, or jump to tests, migrations, translations, config and CI.
• Save the filters you use as a button in the top bar, or add a ready one for JavaScript, Python, PHP, Go or Java.

Never read a file twice
• Mark files or whole folders as viewed and they leave the list. The ring shows what is left.
• When someone pushes while you review, a bar counts what changed: changed since your last view, modified, added and deleted. Refresh, then step through only those files.
• Files changed by a new push come back on their own, labelled Changed since last view.

Everything else in one place
• GitHub comment threads under their lines, and the conversation above the files.
• Unified or split diffs, for every file or just one.
• Pictures before and after, side by side.
• The pull request description one click away.
• Pick commits or a range of commits to review only what changed there.
• Themes (PR Sift, GitHub, Minimal, Soft, Mono) in light, dark or system mode, with seven code color schemes.
• Interface size and Code size to make the whole review, or only the code, larger or smaller.
• Open every pull request straight in PR Sift, if you want.
• Export your notes, viewed files and settings to one file, and import it on another computer.

What's new in 1.11
• A short welcome shows you around after you install.
• What's new and the changelog are one press away, with short films of the newest features.
• Ready filters for five languages.
• MCP in the top bar connects your AI.
• A calmer settings page, and PR Sift's own black and white look by default.
Every version, in plain words: https://pr-sift.haythamasalama.me/changelog/

Private by design
Free and open source (MIT). No account, no server, no analytics. PR Sift talks only to GitHub. If you connect your own AI, it also talks to that assistant on your computer, and only after you turn it on. A GitHub token is optional: it is for the pull request list, and to approve, comment and merge.

Not affiliated with GitHub.
```

| Field              | Value                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| Category           | Developer Tools                                                                                     |
| Language           | English                                                                                             |
| Store icon         | `apps/extension/icons/icon-128.png`                                                                 |
| Screenshots        | `media/store/screenshot-1-hide-the-noise.png` to `screenshot-5-merge.png` (1280x800), in this order |
| Small promo tile   | `media/store/promo-small-440x280.png`                                                               |
| Marquee promo tile | `media/store/promo-marquee-1400x560.png`                                                            |
| Promo video        | https://www.youtube.com/watch?v=qxMYc_At-fY                                                         |
| Homepage URL       | https://pr-sift.haythamasalama.me/                                                                  |
| Support URL        | https://github.com/haythamasalama/pr-sift/issues                                                    |

## Privacy tab

**Single purpose**

```text
Helps people review large GitHub pull requests: filter changed files, track viewed files, keep private notes, and review or merge from the Files changed page.
```

**Permission justifications**

| Permission                                   | Justification                                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `storage`                                    | Saves settings, viewed files and private notes locally in the browser.                                               |
| `scripting`                                  | Loads the packaged code highlighter into a GitHub tab only when a review opens there.                                |
| `https://github.com/*`                       | Shows the review on pull request pages and reads the pull request diff with the user's login.                        |
| `https://patch-diff.githubusercontent.com/*` | GitHub redirects some diff downloads to this host.                                                                   |
| `https://api.github.com/*`                   | Only with a user-added token: lists pull requests, reads large diffs and comments, approves, merges and posts notes. |

**Remote code:** No, all code is in the package.

**Data usage:** tick **Authentication information** only. The optional GitHub token is stored in `chrome.storage.local`
and sent only to `api.github.com`. Then tick all three certifications (not sold, not used for unrelated purposes, not
used for creditworthiness).

**Privacy policy URL:** https://pr-sift.haythamasalama.me/privacy/

## Distribution tab

Free, public, all regions.

## Store page

https://chromewebstore.google.com/detail/pr-sift/kdbgdnoafohnnojmoaaabdomgfigdhln is the `INSTALL_URL` the site's
install buttons use, and the link in the Install section of `README.md`.
