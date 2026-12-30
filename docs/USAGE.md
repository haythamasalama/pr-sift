# Using PR Sift

## Everyday actions

| Action                       | How                                                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Show only one type           | Click a chip under **Types**, e.g. `.php`                                                                              |
| Combine type and change      | Click `.php`, then `added`: only new PHP files                                                                         |
| Always hide a type           | Shift-click or right-click its chip. Remembered across pull requests                                                   |
| Hide a saved filter          | Shift-click or right-click it; click it again to bring its files back                                                  |
| Always hide a folder         | Shift-click or right-click it in the tree, or the eye button on hover                                                  |
| Add your own type            | **+ type**, e.g. `.blade.php`, `.test.ts`                                                                              |
| Undo every filter            | **Reset filters**                                                                                                      |
| Jump to a folder or file     | Click it in the tree; search above the tree opens matching folders                                                     |
| Use a smart filter           | The sparkle button beside the search: categories, recurring folders and parent folders                                 |
| Expand or collapse a subtree | The two icons that show when you hover a folder row; the ones beside **All folders** do the whole tree                 |
| Mark a folder as viewed      | The circle at the end of the folder row                                                                                |
| Hide what you have read      | **Hide viewed**; the ring shows what is left                                                                           |
| Split one file               | The split icon on the file header                                                                                      |
| Review one commit or a range | The commits menu under the title; shift-click a second commit for a range                                              |
| Hide the sidebar             | The panel button beside the search; the rail of icons brings it back                                                   |
| Open or close every file     | The two chevron buttons beside the diff view toggle                                                                    |
| Copy name, path, diff, lines | The copy icon on the file header                                                                                       |
| Write a note on many lines   | Drag from the `+` next to a line, or select code and press **Add note**                                                |
| Resolve, edit or post a note | The icons on the note, or in **Notes**                                                                                 |
| Send notes to an assistant   | **Notes** → **Copy for Claude Code**; the arrow picks Codex, Cursor, GitHub Copilot, Claude, ChatGPT or clipboard only |
| Theme                        | The palette button: system, light or dark                                                                              |

## Tabs

The code, the pull requests and each review you open are tabs at the top of PR Sift. A tab stays where you left it.

| Action                 | How                                                                  |
| ---------------------- | -------------------------------------------------------------------- |
| Go to another tab      | Click it. Back and Forward in the browser work too                   |
| Close a review         | The cross on its tab                                                 |
| Put them on the side   | The panel icon at the top right                                      |
| See the page on GitHub | **GitHub**, at the top right                                         |
| Change the code colors | The palette icon. The arrow keys try each set before you pick it     |
| Read a whole file      | **Open in Code** on the file, in a review                            |
| Leave                  | The cross at the top right, or Escape. GitHub's page is where it was |

## The pull request list

Press **PR Sift** on a repository's pull requests page, or on github.com/pulls for every repository. It needs a GitHub
token.

| Action                 | How                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------- |
| See what waits for you | It comes first, under **Waiting for you**; **Needs review** shows only those to review |
| Filter                 | Click a label, author, CI icon or status on a row, or press **Filter**                 |
| Group                  | **Group by**                                                                           |
| Act on one             | **Approve** and **Merge** on its row; the arrows hold the other ways                   |
| Act on several         | Tick them, then **Approve**, **Merge**, **Close** or **Labels**                        |
| Change labels          | The tag icon beside the title. Type a new name to create a label                       |
| Review one             | Click its title. It opens in its own tab; the arrows go to the next one                |

## A repository's code

Press **PR Sift** on a repository's front page, or on one of its folders or files, to read its code in the same view as a
review.

| Action                  | How                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| Read a file             | Click it in the tree                                                                             |
| Read a whole folder     | Click the folder: its files come one under the other. **All folders** shows the whole repository |
| Go up to a folder       | Click its name in the path above the file                                                        |
| Find a file             | Type its name in the search box. The arrow keys walk the results, and Enter opens the first one  |
| Find words in the files | The same box, under the names. Needs a token, and GitHub searches the default branch only        |
| Read a README           | It opens on **Preview**. **Code** shows its Markdown                                             |
| Filter                  | The same types, quick and saved filters and hidden files as in a review                          |
| Switch branch           | The branch name before the file types                                                            |

## Settings

Open the extension options from the toolbar icon. Theme changes apply at once; other changes reach open reviews when
you press **Save**.

- **GitHub token (optional).** Used only to post a note as a review comment, and as a fallback when GitHub refuses to
  load a very large diff. Use a classic token with the **repo** scope. **Create a token** in PR Sift opens
  GitHub with the name and scope filled in.
- **Hidden files.** Path patterns (`**/*.lock`) and change types hidden until you turn on **Hidden**.
- **Defaults.** Hide viewed files, unified or split view.
- **Presets.** Named sets of path patterns shown as buttons in the review, for example
  `[{ "name": "Backend", "include": ["src/**"] }]`.

## Limitations

- Reading uses GitHub's `.diff` endpoint. GitHub may refuse very large pull requests; with a token the extension
  falls back to the API, which lists at most 3000 files.
- New-commit detection looks for GitHub's own refresh control, which GitHub may change. Periodic checking is the
  fallback.
- GitHub Enterprise Server is not supported yet.
