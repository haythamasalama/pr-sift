# Privacy

PR Sift does not collect or sell any data. It has no server of its own, analytics or tracking. Your code goes to an AI assistant
only if you connect one yourself, which is off until you turn it on.

## What it stores

Everything is stored locally with `chrome.storage.local`:

- your settings (filters, layout, remembered choices);
- which files you marked as viewed, per pull request;
- your private notes, per pull request;
- an optional GitHub token, if you add one. It is never synced and only sent to `api.github.com`.

Uninstalling the extension deletes all of it.

To open a pull request again faster, the last four you opened, and the last five pull request lists, are kept in `chrome.storage.session`. That is memory
only: the extension alone can read it, and Chrome clears it when it closes. The reviews you have open as tabs are remembered in
the browser tab itself, with their titles, until you close it.

## Network access

| Host                               | Why                                                                                                                                           |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `github.com`                       | Read the pull request's diff, title and description, and a repository's files when you open its code, with your login                         |
| `patch-diff.githubusercontent.com` | GitHub redirects some `.diff` downloads here                                                                                                  |
| `api.github.com`                   | Only with a token: fallback reading, comments, posting, approving, merging, pull request lists, and reading and searching a repository's code |
| `avatars.githubusercontent.com`    | Profile pictures of the author and commenters, as GitHub shows them                                                                           |
| `raw.githubusercontent.com`        | The short clips of the welcome and What’s new pages, from PR Sift’s own public repository                                                     |

Unless you connect an assistant, PR Sift never sends your notes or code anywhere else. Your token only ever goes to GitHub. Notes are posted to GitHub only when you press
**Post to GitHub** and confirm. A pull request is approved or merged only when you press **Approve** or the merge button
in its dialog, and closed only when you confirm **Close pull request**. Labels change only when you tick them in the label
menu.

**Export** in Settings saves your notes, viewed files and settings to a file on your computer. Your token is not in it, and
the file is not sent anywhere.

Words you search for in a repository's code, and the names of functions you press there, go to GitHub's own search and nowhere
else.

**Copy prompt** puts your notes on the clipboard. You paste them yourself.

**Check for updates** asks Chrome to look for a new version, as Chrome already does on its own every few hours.
**What’s new** and **Rate PR Sift** only open a page in a new tab. The clips there and in the welcome are read from GitHub
like any public file, with nothing about you or your pull requests.

## Connecting an assistant (beta)

**Settings › MCP › Connect your AI** is off by default. While it is on and a review is open, PR Sift looks for its MCP
server on this computer (`127.0.0.1`, ports 47821 to 47826) and answers what the assistant asks about that review:

- it can read the pull request's title, branches, files, changes and your private notes on it;
- it can mark files viewed or not viewed, choose which files the list shows, scroll to a file, add private notes and
  open the merge window, where only you can press Merge;
- it cannot read your GitHub token, and cannot comment, approve or merge.

The server is a program you add to your assistant yourself. It passes the answers to that assistant, such as Claude Code,
and what happens to them then is up to the assistant and its provider. The server itself contacts nobody and stores only
a random key, in `~/.pr-sift/mcp-key`. PR Sift keeps a copy of that key, so another program on the same port is refused.

## Permissions

- `storage`: the local data above.
- `scripting`: loads the code colouring into a GitHub page only when a review there needs it, instead of on every
  page.
- Host access to the three hosts above, and nothing else.
