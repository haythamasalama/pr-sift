# Using PR Sift

## Everyday actions

| Action                          | How                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Show only one type              | Click its chip over the files, e.g. `.php`. The less common ones are behind **More**                   |
| Combine type and change         | Click `.php`, then `added`: only new PHP files                                                         |
| Always hide a type              | Shift-click or right-click its chip. Remembered across pull requests                                   |
| Use a saved filter              | Click it at the start of the filters. **All** leaves it. The pencil edits them                         |
| Hide a saved filter             | Shift-click or right-click it; click it again to bring its files back                                  |
| Save what you see as a filter   | **Save view**, after the filters, while a type or a folder is chosen                                   |
| Always hide a folder            | Shift-click or right-click it in the tree, or the eye button on hover                                  |
| Bring a hidden folder back      | **Hidden folders**, in the filters                                                                     |
| Add your own type               | The **+** after the types, e.g. `.blade.php`, `.test.ts`                                               |
| Undo every filter               | The **Reset** arrow after the filters                                                                  |
| Jump to a folder or file        | Click it in the tree, or type its name in the search box and press Enter                               |
| Find words in the changes       | The same box, under the names, or Cmd/Ctrl+F; Enter and Shift+Enter walk from file to file             |
| Use a smart filter              | The filter icon over the tree: categories, recurring folders and parent folders                        |
| Expand or collapse a subtree    | The two icons that show when you hover a folder row; the ones beside **All folders** do the whole tree |
| Mark a folder as viewed         | The box before the folder's name                                                                       |
| Hide what you have read         | The **Hide viewed** switch; the ring beside **Approve** shows what is left                             |
| Split one file                  | The split icon on the file header                                                                      |
| Read a whole file               | The code icon on the file header. It opens in the **Code** tab, on the branch of the pull request      |
| Review one commit or a range    | The commits menu under the title; shift-click a second commit for a range                              |
| See comments or the description | **Comments** and **Description** under the title                                                       |
| Hide the sidebar                | The panel button at the top left. It stays there to bring the sidebar back                             |
| Open or close every file        | The two chevron buttons beside the diff view toggle                                                    |
| Copy name, path, diff, lines    | The copy icon on the file header                                                                       |
| Write a note on many lines      | Drag from the `+` next to a line, or select code and press **Add note**                                |
| Resolve, edit or post a note    | The icons on the note, or in **Notes**                                                                 |
| Send notes to an assistant      | **Notes** → **Copy prompt**, then paste it in Claude Code, Codex, ChatGPT or any other                 |
| Theme                           | The palette icon; **Settings → Appearance** has light, dark and the sizes too                          |

## State, approval and merging

Approving, merging and closing need a GitHub token.

| Action                | How                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------- |
| See what it waits for | The state under the title. It shows what matters most, and how many more hold with it                         |
| Settle it             | Press the state: each one has what settles it, such as **Resolve**, **Update branch** or **Ready for review** |
| See who reviewed it   | Press the state: who approved, who asked for changes, and when                                                |
| Approve               | **Approve**. Its arrow has a comment, or asking for changes                                                   |
| Merge                 | **Merge** opens a small window under it. Its arrow picks squash, a merge commit or rebase first               |
| Change the commit     | **Message and co-authors** in that window. The same line says who is left out, such as _Without Claude_       |
| Close a pull request  | Press the state, then **Close pull request**. It asks first                                                   |
| Read a new push       | **Refresh** beside **Approve**, or the R key. Then U goes to the next file that changed                       |

## Tabs

The code, the pull requests and each review you open are tabs in PR Sift, on top or on the side. A tab stays where you left it.

| Action                     | How                                                                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Go to another tab          | Click it. Back and Forward in the browser work too                                                        |
| Tell reviews apart         | Each tab has the number, and a ring for how much you have viewed. Rest the pointer on it for the title    |
| See two reviews at once    | Drag a tab onto one half of the page, or right-click it and pick **Split right**. The cross closes a side |
| Close a review             | The cross on its tab                                                                                      |
| Put them on the side       | The palette icon: **Top bar** or **Sidebar**                                                              |
| Change how it looks        | The palette icon: the theme, the code colors and the file icons, in one menu                              |
| Go back                    | The arrow before the repository's name. It says where it leads                                            |
| See what an update brought | **What's new**, beside the tabs. A dot marks a new version until you open it                              |
| Leave                      | The cross at the top right, or Escape. GitHub's page is where it was                                      |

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

## A repository's code

Press **PR Sift** on a repository's front page, or on one of its folders or files, to read its code in the same view as a
review.

| Action                        | How                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Read a file                   | Click it in the tree                                                                                                      |
| Keep a file open              | Double click it, or press it with Cmd/Ctrl. Without that, the next file takes its tab                                     |
| Move between open files       | Press a tab, or Alt+1 to Alt+9. The path of the file is in the bar under the code                                         |
| Close a file                  | The X on its tab, a middle click, or Alt+W                                                                                |
| See two files side by side    | Drag a tab onto the left or the right half, or right-click it. The button at the end of the header does it too            |
| Open a file on the other side | Press it in the tree with Alt                                                                                             |
| Arrange the tabs              | Drag them along the row, or into the other one                                                                            |
| Compare the two files         | **Show differences**, under the right one                                                                                 |
| Go back to one file           | The X at the end of a side. Its tabs go to the other                                                                      |
| Read a whole folder           | Click the folder: its files come one under the other. The repository's name shows every file                              |
| Go up to a folder             | Click its name in the path under the code                                                                                 |
| Find a file                   | Type its name in the search box. The arrow keys walk the results, and Enter opens the first one                           |
| Find words in the files       | The same box. The open file comes first, then the others. Those need a token, and GitHub searches the default branch only |
| Find in the open file         | Cmd/Ctrl+F, or the icon in the file's header. Enter and Shift+Enter move between the matches, and Escape closes it        |
| See where a function is used  | Press a function or a class: where it is defined, and every use. Press a line to go there                                 |
| Walk the uses                 | The arrows in the file's header go from use to use, also into other files                                                 |
| Go to the definition          | Cmd/Ctrl and press the name                                                                                               |
| Go back after a jump          | The arrow before the tabs                                                                                                 |
| Read a README                 | It opens on **Preview**. **Code** shows its Markdown                                                                      |
| Filter                        | **Filter** over the tree: types, saved filters and folders                                                                |
| Switch branch                 | The branch name over the tree                                                                                             |

Uses are found by name, not by a compiler, so two functions with the same name show together. Uses in other files need a
token.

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
- **MCP.** Connect your AI, so it can read the pull request on screen and mark files as viewed. The MCP button on top of PR
  Sift has a green dot while it is connected and a red one when it is not.

## Limitations

- Reading uses GitHub's `.diff` endpoint. GitHub may refuse very large pull requests; with a token the extension
  falls back to the API, which lists at most 3000 files.
- New-commit detection looks for GitHub's own refresh control, which GitHub may change. Periodic checking is the
  fallback.
- Searching a review covers the changed lines and those around them, not the rest of a file. Files that GitHub sends without their
  text, binary or very large ones, are counted as "could not be searched".
- Code search is GitHub's: the default branch only, files under 384 KB, and about ten searches a minute.
- GitHub Enterprise Server is not supported yet.
