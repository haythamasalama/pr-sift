# Using PR Sift

## Everyday actions

| Action                       | How                                                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Show only one type           | Click its chip over the files, e.g. `.php`                                                                             |
| Combine type and change      | Click `.php`, then `added`: only new PHP files                                                                         |
| Always hide a type           | Shift-click or right-click its chip. Remembered across pull requests                                                   |
| Use a saved filter           | Click it in the switch under the types. **All** leaves it. The pencil edits them                                       |
| Hide a saved filter          | Shift-click or right-click it; click it again to bring its files back                                                  |
| Always hide a folder         | Shift-click or right-click it in the tree, or the eye button on hover                                                  |
| Add your own type            | **+ type**, e.g. `.blade.php`, `.test.ts`                                                                              |
| Undo every filter            | **Reset**                                                                                                              |
| Jump to a folder or file     | Click it in the tree; search above the tree opens matching folders                                                     |
| Use a smart filter           | The sparkle button over the tree: categories, recurring folders and parent folders                                     |
| Expand or collapse a subtree | The two icons that show when you hover a folder row; the ones beside **All folders** do the whole tree                 |
| Mark a folder as viewed      | The box before the folder's name                                                                                       |
| Hide what you have read      | **Hide viewed**; the ring shows what is left                                                                           |
| Split one file               | The split icon on the file header                                                                                      |
| Review one commit or a range | The commits menu under the title; shift-click a second commit for a range                                              |
| Hide the sidebar             | The panel button at the top left. It stays there to bring the sidebar back                                             |
| Open or close every file     | The two chevron buttons beside the diff view toggle                                                                    |
| Copy name, path, diff, lines | The copy icon on the file header                                                                                       |
| Write a note on many lines   | Drag from the `+` next to a line, or select code and press **Add note**                                                |
| Resolve, edit or post a note | The icons on the note, or in **Notes**                                                                                 |
| Send notes to an assistant   | **Notes** → **Copy for Claude Code**; the arrow picks Codex, Cursor, GitHub Copilot, Claude, ChatGPT or clipboard only |
| Theme                        | The palette icon at the top; **Settings → Appearance** has light, dark and the sizes too                               |

## Tabs

The code, the pull requests and each review you open are tabs at the top of PR Sift. A tab stays where you left it.

| Action               | How                                                                  |
| -------------------- | -------------------------------------------------------------------- |
| Go to another tab    | Click it. Back and Forward in the browser work too                   |
| Tell reviews apart   | Each tab has the number. Rest the pointer on it for the title        |
| Close a review       | The cross on its tab                                                 |
| Put them on the side | The palette icon: **Top bar** or **Sidebar**                         |
| Change how it looks  | The palette icon: the theme and the code colors, in one menu         |
| Read a whole file    | The code icon on the file, in a review                               |
| Leave                | The cross at the top right, or Escape. GitHub's page is where it was |

## The pull request list

Press **PR Sift** on a repository's pull requests page, or on github.com/pulls for every repository. It needs a GitHub
token.

| Action                 | How                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------- |
| See what waits for you | It comes first, under **Waiting for you**; **Needs review** shows only those to review |
| Filter                 | Click a label, author, CI icon or status on a row, or press **Filter**                 |
| Group                  | **Group**, at the right                                                                |
| Act on one             | **Approve** and **Merge** on its row; the arrows hold the other ways                   |
| Act on several         | Tick them, then **Approve**, **Merge**, **Close** or **Labels**                        |
| Change labels          | The tag icon beside the title. Type a new name to create a label                       |
| Review one             | Click its title. It opens in its own tab; the arrows go to the next one                |
| Go back                | The arrow before the repository's name. It says where it leads                         |

## A repository's code

Press **PR Sift** on a repository's front page, or on one of its folders or files, to read its code in the same view as a
review.

| Action                  | How                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| Read a file             | Click it in the tree                                                                            |
| Read a whole folder     | Click the folder: its files come one under the other. The repository's name shows every file    |
| Go up to a folder       | Click its name in the path above the file                                                       |
| Find a file             | Type its name in the search box. The arrow keys walk the results, and Enter opens the first one |
| Find words in the files | The same box, under the names. Needs a token, and GitHub searches the default branch only       |
| Read a README           | It opens on **Preview**. **Code** shows its Markdown                                            |
| Filter                  | **Filter** over the tree: types, saved filters and folders                                      |
| Switch branch           | The branch name over the tree                                                                   |

## Settings

The PR Sift icon in the browser's toolbar always opens the settings, with What's new and the Changelog above them. In a
review they are behind the gear. Every change applies at once.

- **General.** Check for updates, your GitHub account, whether PR Sift opens by itself, the AI co-authors a squash leaves
  out, and a backup or a reset. The account is optional: it lets you approve, comment and merge, and helps when GitHub
  refuses to load a very large diff. Use a classic token with the **repo** scope. **Create a token** opens GitHub with the
  name and scope filled in.
- **Appearance.** Mode, theme and interface size, then your code (colors and size) and your files (icons, indent and guide
  lines), each with a sample of what you pick.
- **Filters.** Saved filters are named sets of path patterns, such as `src/**`, shown as buttons in the review. Press one to
  edit it, or press **Add** for a new one or an example. **Always hidden** has the paths (`**/*.lock`) and the kinds of
  change that stay out of the review until you show them.
- **MCP.** Connect your AI, so it can read the pull request on screen and mark files as viewed.

## Limitations

- Reading uses GitHub's `.diff` endpoint. GitHub may refuse very large pull requests; with a token the extension
  falls back to the API, which lists at most 3000 files.
- New-commit detection looks for GitHub's own refresh control, which GitHub may change. Periodic checking is the
  fallback.
- GitHub Enterprise Server is not supported yet.
