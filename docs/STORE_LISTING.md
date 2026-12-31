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

It says what PR Sift is, not what one version brought, so it stays right after a release. The store shows plain text, so
each feature is a line in capitals with a sentence or two under it.
Never list product, language or theme names, and never use one keyword more than five times: the store refuses that as
[keyword spam](https://developer.chrome.com/docs/webstore/program-policies/listing-requirements).

```text
Review big GitHub pull requests without the noise. PR Sift opens a focused review on top of the page, so 214 changed files become the 12 that matter.

Code review for large diffs, all in one place: filter the files, track what you read, write notes and ask your AI.

SEE ONLY THE FILES THAT MATTER
Filter changed files by type, folder or status. Hide tests, docs, translations and lock files, and save the filters you use every day.

OPEN ANY REPOSITORY
Browse and search its code in the same view, and keep several reviews open in tabs.

READ EVERY FILE ONCE
Mark a file as viewed and it stays out of your way. After a new push, only what changed comes back.

WRITE NOTES ON ANY LINE
Keep them private, post them as code review comments, or copy them all as one prompt for your AI.

BRING YOUR OWN AI, WITH MCP (BETA)
Connect your coding assistant. It answers questions about the diff, marks files as viewed and adds private notes. It can never comment, approve or merge, and it is off until you turn it on.

ALL YOUR PULL REQUESTS IN ONE LIST
What waits for your review comes first. Failing checks, merge conflicts, requested changes and drafts are clear at a glance.

APPROVE AND MERGE
Approve or request changes, then squash, merge or rebase without leaving the page. AI co-authors start unchecked, so your history stays yours.

MAKE IT YOURS
Unified or split diff, light and dark themes, syntax colors and your own code size.

START IN A MINUTE
1. Install PR Sift.
2. Open any pull request on GitHub.
3. Press the PR Sift button.

FREE, PRIVATE AND OPEN SOURCE
No account, no server and no analytics. PR Sift talks only to GitHub. If you connect an AI assistant, the code you ask about goes to it. A token is optional: it is for the list, and to approve, comment and merge.

PR Sift is an independent project, not affiliated with or endorsed by GitHub.
```

| Field              | Value                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------- |
| Category           | Developer Tools                                                                              |
| Language           | English                                                                                      |
| Store icon         | `apps/extension/icons/icon-128.png`                                                          |
| Screenshots        | `media/store/screenshot-1-review.png` to `screenshot-5-ai-mcp.png` (1280x800), in this order |
| Small promo tile   | `media/store/promo-small-440x280.png`                                                        |
| Marquee promo tile | `media/store/promo-marquee-1400x560.png`                                                     |
| Homepage URL       | https://pr-sift.haythamasalama.me/                                                           |
| Support URL        | https://github.com/haythamasalama/pr-sift/issues                                             |

## Privacy tab

**Single purpose**

```text
Helps people review large GitHub pull requests: filter changed files, track viewed files, keep private notes, and review or merge from the Files changed page.
```

**Permission justifications**

| Permission                                   | Justification                                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `storage`                                    | Saves settings, viewed files and private notes locally in the browser.                                               |
| `scripting`                                  | Loads the packaged code highlighter and file icons into a GitHub tab only when PR Sift opens there.                  |
| `https://github.com/*`                       | Shows PR Sift on GitHub pages and reads the pull request diff and the repository's code with the user's login.       |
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
