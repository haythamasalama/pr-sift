# Changelog

Each entry starts with the area it touches: Filters, Tree, Review, Code, Notes, AI, Views, Appearance, Security or License. New work
goes under `## Unreleased` until the next release moves it under its version and date.

## 1.15.1 - 2027-01-02

### Added

- Review: The words that changed inside a line stand out in a deeper red or green, in Unified and Split and in every theme. A
  line that was written anew keeps one colour, and a change of spaces alone colours only the spaces.

### Changed

- Review: A long line in Unified goes on under itself, as in Split, so what changed at its end is on the screen.

## 1.15.0 - 2027-01-02

### Added

- Review: Two pull requests beside each other. Drag a tab onto the left or the right half of the page, or right-click it and pick
  Split right or Split left. The split button on top does the same and asks for the other tab. Each side is a whole review with
  its own files, Approve and Merge, and the two can come from different repositories. They stand together as one tab. Drag the
  line between them to resize, double-click it for two equal sides, and close a side with its cross.
- Code: Keep several files open as tabs. A file you only look at opens in one tab with a slanted name, and the next file takes
  its place. Double click a file, or press it with Cmd/Ctrl, to keep it. Going to where a function is used keeps the file you
  came from. Each file comes back where you left it, also after a reload. Alt+W closes a tab and Alt+1 to Alt+9 move between
  them.
- Code: Two files beside each other. Drag a tab onto the left or the right half of the code, or right-click it and pick Split
  right or Split left. The split button in the header opens the same file on both sides, and Alt with a press in the tree opens
  a file on the other one. Drag tabs to put them in order or to move them across, drag the line between the sides to resize
  them, and double-click it for two equal sides. Closing a side takes its tabs to the other.
- Code: Show differences, under two files that stand beside each other, colours the lines that differ, keeps the equal ones
  level and scrolls both files together.

### Changed

- Code: The path and the number of lines now stand in a thin bar under the code.
- Code: Long files are much lighter. Only the lines near the screen are drawn in full, and a file that was open keeps its
  colours, so going back to it takes about half the work.

## 1.14.0 - 2027-01-01

### Added

- Review: The search box over the files now looks inside the changes too: file names first, then every added, deleted or
  nearby line with the words. Press a line to go there, also in a file you already viewed. Cmd/Ctrl+F finds in the changes
  and walks the matches from file to file. Words in files that your filters hide are listed apart, and files that GitHub
  sent without their text are named, so a search that finds nothing tells you where it could not look.

### Changed

- Review: Typing in the search box lists what was found in place of the file tree, and no longer hides files from the page.

## 1.13.0 - 2027-01-01

### Added

- Code: Find in the open file with Cmd/Ctrl+F or the icon in its header. The bar says which match you are on, and the arrows or
  Enter move between them. The search box beside the files now lists the open file's matches first, at once.
- Code: Press a function or a class to see where it is defined and every place that uses it, then press a line to go there. The
  arrows in the header walk the uses from file to file, and the arrow before the path takes you back. Cmd/Ctrl and a press
  go straight to the definition. Uses are found by name, so functions with the same name show together.

### Changed

- Views: What's new stands beside the tabs wherever they are, on top or on the side. A dot marks a new version
  until you open it.
- Review: Merge opens a small window under its button instead of a tall panel. The commit message and the co-authors are one
  press away, and the line over them says who is left off the commit.

### Fixed

- Tree: The scrollbar no longer covers the icons that say whether a file was added, changed or deleted. It stands at the edge
  of the column, also in Code and its search.

## 1.12.0 - 2026-12-31

### Added

- Views: Move between the code, the pull requests and every review you opened without leaving PR Sift. They are tabs now, on
  top or on the side, and each stays where you left it. A review's tab shows its number and how much of it you have viewed,
  and the Pull requests tab how many are open. Rest the pointer on a review for its title, branch and state. The corner names
  the repository you are in, and Code and Pull requests beside it are always that repository's. Back and Forward work
  between the tabs, and the address is always GitHub's own.
- Views: The arrow before the repository's name takes you back to where you came from, and says where that is. A review goes
  back to the list you opened it from, a file you opened in Code goes back to its review, and a repository goes back to the
  pull requests of all repositories, also when you opened PR Sift inside one. It never closes a tab.
- Code: The PR Sift button now shows on a repository's code too, and opens it in the same view as a review: the file tree
  and the file types and saved filters, behind one Filter button. Click a file to read it alone, or a folder to read its
  files one under the other. One search box finds files by name and words inside the code. Switch branches, and see pictures as
  pictures.
- Code: A README or any Markdown file opens as GitHub shows it, with Preview and Code to switch. Links to other files of the
  repository open in PR Sift.
- Review: Open in Code, on every file of a review, shows the whole file in the Code tab, on the pull request's branch.
- Review: Every state of a pull request has its name under the title: also Needs your review, Needs review, Approved and In
  merge queue. It is one button that shows the state that matters most, and how many more hold with it. Press it to read them
  all, each with what settles it, such as Resolve, Update branch or Ready for review.
- Review: See who approved a pull request, and who asked for changes. Press its state: each person is there with when they said
  it, and pressing a name opens their review on GitHub.
- Review: **Approved** stays on the button after the pull request is merged. It went back to Approve before.
- Review: Close a pull request without leaving the review. Press its state, then Close pull request. PR Sift asks first, and
  can delete the branch too.
- Appearance: Pick the theme, the file icons, the code colors and the place of the tabs from one menu at the foot of the sidebar,
  or at the top of PR Sift. It is small and stays the same size: one list at a time, which opens at what is on now. Each choice
  shows a sample beside its name, and moving through the code colors shows each set on the code behind it.
- Appearance: Five more themes in the shape of Soft, in the colors of well-known editor themes: Catppuccin, Rosé Pine, Tokyo
  Night, Everforest and Gruvbox. Each has a light and a dark version.
- Appearance: Code colors has four more sets: Nord, Rosé Pine, Vitesse and VS Code. Every set, old and new, was tuned to read
  well in light and dark.
- Tree: Files and folders have icons for what they are, in the review and in the code. Settings > Appearance > File icons
  picks Soft, in the theme's colours, Material, as in VS Code, or Plain, the grey icons from before.
- What's new: The page tells this version as one story on the real screens. Scroll, and the pointer opens the code, looks for a
  word in it, moves between pull requests, writes a note, approves and merges. Each earlier version keeps a page of its own.
  It opens once by itself after this update, in a tab behind the first pull request you look at. Whoever comes from a version
  before 1.11 gets the welcome instead, which ends there.
- Welcome: A new step shows how to read and search the code of a repository. The page takes the color of each step, and the
  last one has the nine themes by name: point at one to see it, press it to keep it.

### Changed

- Review: The top of a review is one calm line under the title: who opened it, its state with what you can do about it, the two
  branches, then the commits, the linked issues, the comments and the description. Comments and the description open under it.
  Two rows are gone, so the code starts higher.
- Filters: The filters over a review stand on one line while there is room, and the less common file types wait behind "More".
  Every number is a badge, so counts are easy to compare.
- Filters: The folders you always hide are one button, Hidden folders, and only when one has files in the pull request. Press
  it to see them and bring one back.
- Filters: A chip you choose keeps its own color: green for added, amber for modified, red for deleted. One you always hide is
  crossed out in red with a closed eye, so it never looks switched off.
- Review: New commits show as one Refresh button beside Approve, so the code below never moves. Rest the pointer on it for who
  pushed and what changed.
- Appearance: A calmer look, and themes that differ at a glance. The page is plain white in all of them. Behind the tabs,
  PR Sift is a pale grey, GitHub a cool blue, Soft a lavender and Mono a white with a touch of green. The open review lies on the bar with a faint
  shade round its tab. Buttons and lines are quieter, and corners are rounder. Text is darker, or lighter in dark mode, so names,
  numbers and labels are easy to read in every theme.
- Appearance: The PR Sift theme has a new look of its own: Inter for the letters, thin icons in full ink, pale badges, and a thin
  line round everything you press.
- Appearance: Rest the pointer on an icon and its name shows right away, in PR Sift's own look, and at once on the next one.
- Settings: The gear moved to the foot of the sidebar, or to the top of PR Sift when the tabs are there, and works from the pull
  requests and the code as well. **What's new** is beside it by name in the sidebar. The bar on top keeps only MCP,
  Appearance, Settings and Close, and shows what is new when an update brings something.
- MCP: Its button is in the bar, with a green dot while your AI is connected and a red one when it is not. There is no dot until you
  turn it on. Press it for its settings.
- Settings: A new look for the settings, the same in the review and on their own page. General has the updates, your account, a
  backup and a reset, each in one row. Appearance shows your code and your files, with what changes them right below. What's new
  is at the foot with the version. The other links are gone.
- Settings: Saved filters are chips with their count. Press one to change it below, a path at a time, and paste a list to add
  them all. **Add** has a new filter and the examples. What is always hidden says how many files it hides here.
- Settings: Once your AI is connected, MCP folds away how to add it and what you can ask. Both open again with a press.
- Settings: A new filter that has only a name so far no longer disappears when you leave its field.
- Views: The pull request list is easier to scan. Each repository is a band of its own, with clear lines between the pull
  requests, badges for every number and a clear mark on the ones you ticked. Press a repository to open its code beside the
  list, or the arrow to fold it. Filter, Group, View and the row height are at the right. View has a small badge for how many
  details you hid, and a filter with nothing to choose from says None.
- Review: How far you are is said once, beside Approve: a ring with its number and the word viewed. It moves with every file you
  mark and ends in a check. The line at the foot of the files is gone.
- Appearance: What is on in a switch is white on a grey track, with no line of its own. Every search box is the same one: it has
  its own clear button, and Escape empties it before it closes anything.
- Notes: Writing a private note looks like the rest of PR Sift. The lines you chose go one shade deeper and stay green
  or red. The note is one white card with its lines, Cancel and Save in one row, and it looks the same once saved.
- Notes: Pressing + on another line while you write takes the note there with its words.
- Notes: A note in Arabic or Hebrew reads from the right.
- Notes: The numbers of a saved note's lines stand on a darker ground, and pointing at the note makes the whole lines stand out.
- Notes: The window with all your notes has tabs for Open, Resolved and All, each with its count. The note comes first and its
  code under it, and pressing its lines takes you there in the code. Delete takes away only what the tab shows. **Copy prompt**
  copies the open notes for any AI. It used to ask which one, and the copied text was the same.
- Filters: Your saved filters come first in the row and nothing you press moves any more. Notes has a button of its own beside
  them, there whenever the pull request has a note, and it shows files you have viewed too.
- Appearance: Every small button, menu and switch takes its corners from the theme you picked. They were the same in all of them.
- Tree: The number beside All folders keeps counting while viewed files are hidden, where it used to stay at 0.
- Tree: The sidebar hides and comes back with one button, which stays in the same place on every page.
- Appearance: Mono is easier on the eyes. Its grey is now a white with a touch of green, its green is calmer, its lines are thin and
  it has no shadows. Its words are as large as in the other themes.
- Review: What a button or an icon does, and why Merge is off, shows in PR Sift's own look under the button. It used to be the
  browser's grey bubble, on top of the button. A name you can already read in full is not repeated.
- Sidebar: A line sets What's new, Appearance and Settings apart from the files above them, so the last file no longer looks cut
  off. The page beside the sidebar has rounder corners.
- Tree: Smart filters has the filter icon. The stars now always mean **What's new**.
- Review: A file's header keeps its round corners while it stays at the top and its code moves under it.
- Review: **Hide viewed** is a switch at the end of the filters, so you can tell at a glance whether it is on. It no longer moves
  when you press it.
- Notes: Moving the pointer fast over the lines shows one + at a time, not a trail of them.
- What's new: The menu on the What's new, Changelog and Settings pages is the one of the new website: only words at the top, and a
  clear sheet of glass under them once you scroll.

### Removed

- Appearance: The Minimal theme, and the code colors One and Night Owl, so the lists stay short. If you used one, PR Sift moves
  you to the closest: PR Sift for Minimal, Catppuccin for One and Tokyo Night for Night Owl.

## 1.11.2 - 2026-12-31

### Fixed

- Review: The description of a pull request shows again. GitHub moved it on its new pull request page, and PR Sift now reads it
  from there too.

## 1.11.1 - 2026-12-31

### Changed

- Review: **Skip** closes **Get started** for good, and the circle beside each step marks it as done without trying it. The X
  still puts the list away in the top bar.

## 1.11.0 - 2026-12-30

### Added

- Review: **What's new** opens a page that shows the newest version in short clips and says where to find each thing. A
  changelog beside it has every version in plain words. It is always in the review's top bar and above the
  settings, marked while there is something new.
- Review: After an update you can't miss what it brought. The PR Sift button says **New** and explains it in a small card,
  once, and the top bar keeps it marked until you read it. An update that only fixes something stays silent.
- Review: **MCP** in the top bar opens the page that connects your AI.
- Review: A new user finds **Get started** in a corner of the first review: five things to try on their own pull request,
  each one press away. A step brings back the files it needs, ticks itself once it is done, and leads to the next. The
  list can be put away in the top bar.
- Settings: One-click filter examples for JavaScript, Python, PHP, Go and Java.
- Settings: A welcome opens once, right after PR Sift is installed. Six short steps, with clips of the real review, show
  what it does and where to press. The last one lets you pick your look and leads to your pull requests or a sample one.
  If you already use PR Sift, it opens once too: in a tab behind the first pull request page you open after this update, in
  place of the card. **See the welcome again** in About opens it again.

### Changed

- Review: The PR Sift button has a new shape. It looks the same in every theme, and shows no text under the pointer.
- Review: Resting the pointer on the PR Sift icon in the browser's toolbar shows its name only, without a second line.
- Review: Smart filters has an icon of its own. The stars now always mean **What's new**.
- Tree: The viewed boxes have the colour of the box on the file, only lighter. In PR Sift's own theme that is a soft black.
- Appearance: PR Sift's own theme is the default now. If you picked a theme yourself, it stays.
- Settings: The settings window in the review is narrower, so it covers less of the code.
- Review: The PR Sift icon in the browser's toolbar shows a small dot when an update waits or brought something new, and no
  longer the word NEW over the logo.
- Review: PR Sift shows right after it is installed on the GitHub tabs that were already open.
- Settings: A new look for the settings page, the same as the welcome and What's new. It shows one part at a time: General,
  Appearance, Filters, MCP and About. Appearance keeps the sizes in a part of their own, above a sample that changes with
  what you pick. Each saved filter is one line until you press it, and About keeps only what matters.
- Settings: What the review itself lets you change, such as the diff view or the merge method, is no longer repeated.

## 1.10.1 - 2026-12-30

### Changed

- Tree: The viewed boxes are smaller and grey, and viewed files keep a readable name, so the names stand out and not the
  boxes.

## 1.10.0 - 2026-12-30

### Added

- Review: PR Sift now opens on GitHub's pull requests pages too. One repository's list, or every repository on
  github.com/pulls, with what waits for you first. Search, filter by author, label, review and checks, or click one of
  them on a row to filter by it. Group by author, status, owner or repository, and approve, merge or close from the row.
  Tick several to approve them with one comment, merge or close them at once, where you are allowed to.
  Add, remove or create labels from a row, or on every ticked one, and filter by them. Opening one shows its review
  with Back, Previous and Next, under its own address to copy or share. Needs a GitHub token. It opens from the PR
  Sift button, or by itself when Open PR Sift automatically is on in settings and a token is saved.
- Settings: Backup, in About. Export your notes, viewed files and settings to one file, and import it on another computer
  or after a reinstall. Your token stays out of the file, and importing keeps the notes you already have.

### Changed

- Appearance: In the PR Sift theme, a focused search box or field has a soft grey outline instead of a black one.
- Appearance: The preview in settings no longer shows an Approve button that looked like something to press.

## 1.9.0 - 2026-12-29

### Added

- Review: Pictures now show in the review, before and after side by side with their size: PNG, JPG, GIF, WebP, AVIF, BMP,
  ICO and SVG. An SVG keeps its code under the picture.

### Fixed

- Review: The New changes bar shows only when a push changes a file. A merge of the base branch, a rebase or a comment no
  longer asks you to refresh for nothing.

## 1.8.1 - 2026-12-28

### Fixed

- Review: An error now says what went wrong and offers what fixes it. A token that expired or was deleted says so instead
  of "Bad credentials", with Update token, and the review opens by itself once you add a new one. The same goes for a
  token that can't see the repository, single sign-on, too many requests, GitHub being down, a pull request that can't be
  opened and a page left open while PR Sift was updated.
- Review: When the token stops working while you review, a bar says so and you can keep reading. Approve and Merge say
  they were not sent, keep your comment, and offer Update token.
- Settings: A saved token that stopped working says so, with the field for a new one right under it. A lost connection is
  no longer reported as a token GitHub didn't accept.

## 1.8.0 - 2026-12-28

### Added

- AI (beta): Connect Claude Code, Codex, Antigravity, Cursor, Copilot CLI or any other MCP client to the review you have
  open, from the new AI tab in settings. Ask what changed, which files changed most and what to watch out for, or have it
  mark every file whose only change is an import path as viewed. A bar shows what it did, with Show only these and Undo.
  It can also read your private notes and open the merge window with AI co-authors left out, where only you can press
  Merge. Off until you turn it on. A short tip points to it once.

## 1.7.3 - 2026-12-25

### Fixed

- Review: No longer stays on the loading skeleton forever when the connection drops or goes quiet. It says "No internet
  connection", "Slow connection" or "Could not reach GitHub", offers Try again, and opens by itself once the connection
  is back.
- Review: A slow connection no longer ends in "A listener indicated an asynchronous response…". A slow download is left
  to finish for as long as data keeps arriving.
- Review: A large pull request no longer opens with files missing when part of the file list fails to load. The missing
  part is asked for again.
- Review: An open review stays readable while you are offline, with a bar that says reviews and merging wait.
- Review: A merge or review whose answer was lost says it may have gone through, instead of looking like it failed.

## 1.7.2 - 2026-12-23

### Fixed

- Review: Switching between Unified and Split quickly no longer leaves the review flipping between them by itself, which
  kept redrawing every file and left files blank while scrolling.

## 1.7.1 - 2026-12-22

### Fixed

- Review: With Open PR Sift automatically on, the review no longer opens over GitHub's conflict editor, so Resolve
  conflicts leads straight to the editor.

## 1.7.0 - 2026-12-21

### Added

- Review: A merge status chip next to Open shows every state GitHub has: conflicts, behind the base branch, changes
  requested, checks failing or running, needs approval, blocked by a rule, and ready to merge. A skeleton shows while
  GitHub is still checking.
- Review: States that need you get one bar under the header with GitHub's own action: Resolve conflicts, Update branch,
  View checks, Ready for review, Delete branch, Reopen or Disable auto-merge. Auto-merge and archived repositories say
  so.
- Review: The merge state updates by itself, quickly after a push or an action and then once a minute, so a conflict
  that appears or clears shows without a reload.

### Fixed

- Review: Approve and Merge stay in place for merged and closed pull requests and without a token, disabled with a
  short reason, like GitHub.
- Review: Viewed files no longer all come back as "Changed since last view" when a large pull request loads through the
  API.
- Review: Approve stays off on your own pull request, and the conflict stays shown, when GitHub doesn't answer for a
  moment.
- Review: Merge turns on again once conflicts are resolved.
- Review: The merge sheet refuses conflicts, drafts and branches that are behind, and loads with a skeleton.
- Review: The Merge without AI button on GitHub's page always sits next to GitHub's merge button, follows it when it is
  enabled, matches its height, and works with GitHub's new merge box, auto-merge and the merge queue.

## 1.6.6 - 2026-12-21

### Fixed

- Filters: Shift-click a saved filter to hide its files, like a type chip. Right-click still works, but a Windows or
  Linux touchpad may have no right-click.
- Tree: Shift-click a folder to always hide it, the same as right-click. Ctrl, Alt and Cmd work too.

## 1.6.5 - 2026-12-20

### Fixed

- Tree: The All folders header, with its viewed count and expand and collapse all, stays at the top of the sidebar
  while the tree scrolls.
- Tree: Every folder starts open, like GitHub's file tree, so you no longer open them one by one.

## 1.6.4 - 2026-12-19

### Fixed

- Review: PR Sift's Merge button turns on as soon as GitHub's own merge button does, after checks pass, an approval
  lands or a new push, without reloading the page.
- Review: The viewed count in the header and under the file tree follows the active filters, so viewing every file in
  a filtered view shows it as done.

## 1.6.3 - 2026-12-14

### Fixed

- Filters: The changed chip looks like the other chips until you select it, so it no longer reads as already
  selected.

## 1.6.2 - 2026-12-08

### Fixed

- Review: Find in page reaches every file in the pull request, not only the files near the screen. A collapsed file
  opens by itself when a match is inside it.

## 1.6.1 - 2026-12-05

### Fixed

- Review: Find in page (Ctrl+F or Cmd+F) searches the review, not the GitHub page hidden behind it, and Enter jumps to
  the next match. Only the review scrolls, so there is one scrollbar.
- Review: Marking a file viewed is calm in both places. Its card fades where it stands while the files below glide up
  into its place, and its row in the tree fades and folds. Marking from the tree animates the card too, and marking
  from the card animates the tree row, instead of either vanishing.

## 1.6.0 - 2026-11-29

### Added

- Appearance: Interface size and Code size in Settings make the whole review, or only the code, larger or smaller.
- Appearance: Settings show one line per appearance option. Theme and Code colors are menus, sizes and Folder indent
  are − and + steppers, and one preview at the bottom shows the tree beside the code.
- Review: When someone pushes while you review, a bar says what changed, counted by kind: changed since last view,
  modified, added and deleted, with who pushed and when. Refresh (or R) loads it.
- Review: After a refresh the bar says Up to date with the same counts. Show only these lists the files that changed,
  and Next changed (or U) moves through them. The file filters get a changed chip too.
- Review: A file that changed after you marked it viewed is labelled Changed since last view, and its tree row gets a
  small dot. Files the latest push added or changed are labelled Added or Updated.
- Review: Cmd/Ctrl+Z undoes the last viewed mark, on any keyboard language.

### Changed

- Tree: Viewed checkboxes sit on the left of each row and are square.
- Review: A file marked viewed while viewed files are hidden fades out instead of vanishing, also when you are scrolled
  into it.
- Filters: The Viewed menu has a history icon.
- Notes: The switch in Private notes is called Keep resolved notes visible in the code, which says what it does.
- Appearance: The PR Sift theme is listed first. GitHub stays the default.

### Fixed

- Review: New pushes show within 30 seconds, or as soon as you come back to the tab, even when the browser had the diff
  cached.
- Review: A file opened from the tree stops a little below the top, and code never shows above a file header that
  sticks to the top.

## 1.5.1 - 2026-11-26

### Changed

- Review: Pull requests open faster. With "Open PR Sift automatically" on, the diff starts downloading while GitHub's
  page is still loading. A pull request you opened before shows at once and refreshes in the background, and hovering
  the PR Sift button starts loading before you click.
- Review: The script PR Sift adds to every GitHub page is half the size. Code colouring loads only when a review needs
  it.

### Fixed

- Review: Approve and Merge stay on the title's row while there is room beside it, also with page zoom or a larger
  default font in Chrome.
- Review: The commits menu uses smaller text, and the time of each commit is short and stays on one line.
- Review: An approval you sent from GitHub or another tab turns Approve into Approved when you come back to the review,
  and Approved has a light green fill so it reads as done.
- Options: When Chrome limits Check for updates, About now says Chrome updates PR Sift on its own within a few hours,
  and Update in Chrome opens the extensions page, where Update checks right away.
- Appearance: The settings page header shows the PR Sift logo, the same as About, instead of a blue tile.
- Options: About's links sit in one tidy list without gaps between rows, and About has its own icon like the other
  sections.
- Options: Always hidden leaves room under its description, its box suggests a new path instead of repeating one already
  in the list, and the token box shows a classic token (`ghp_…`), the kind the page asks for.
- Appearance: The Code colors menu shows its choices again. It opened with no background or text on the settings page.
- Notes: A note on several lines shows all of them in the notes list, not only the last line. Long ranges scroll inside
  the note.

## 1.5.0 - 2026-11-26

### Added

- Review: Pick one commit, or shift-click a second one for a range, from the commits menu under the title. A banner says
  what you are looking at, and All changes goes back.
- Review: Closes #N shows under the title when the pull request links an issue.
- Review: Hide the sidebar to a thin rail of icons; it stays hidden until you bring it back.
- Review: Expand all and Collapse all files, beside the diff view toggle, open or close every file card at once.
- Review: A loading skeleton in the shape of the review panel while the pull request loads.
- Appearance: Themes. Pick GitHub (the default), PR Sift, Minimal, Soft or Mono, and Light, Dark or System, in
  Settings > Appearance. The PR Sift theme follows the website: black and white, IBM Plex and 4 px corners.
- Appearance: Code colors. GitHub, One, Catppuccin, Gruvbox, Solarized, Tokyo Night or Night Owl, each with a light and
  a dark version.
- Filters: Quick filters under the file types: Tests, Docs, Migrations, Translations, Config, CI / Docker and AI (agent
  and prompt files such as CLAUDE.md, AGENTS.md and .claude/). Only the kinds this pull request touches show.

### Changed

- Review: A calmer two-row header. Approve and Merge always keep their place and are disabled with a short reason when
  they cannot be used. On your own pull request Approve and Request changes are off, and the arrow opens Comment.
- Filters: The filter bar has two fixed rows: file types and changes on top, saved filters, folders and the view below.
  Only the first six types show, with +N more for the rest. Hide viewed has a quiet filled style, and the viewed list
  shows only while it is on.
- Filters: Smart filters open from the sparkle button beside the sidebar search.
- Views: Unified and Split use GitHub's rows and columns icons.
- Tree: Viewed marks stay visible on every file and folder. Folder actions show on hover, and All folders is a quiet
  section label with its count.
- Appearance: Menus and popovers have a clearer border, shadow and opening animation.
- Settings: The gear opens settings straight away, in a floating sheet with text tabs, a live preview and simpler
  About. Mode, Merge method and Diff view are segmented choices.
- Appearance: One colour per status: a dot for new things, amber when something needs you (update ready, pull request
  changed), a green version badge after an update, and red when PR Sift needs a reload.
- Review: The header stays on one row from tablet width.

## 1.4.0 - 2026-11-24

### Added

- Tree: Right-click a folder, or use the hide button that shows on hover, to always hide it. It shows as a crossed-out
  chip in the filter bar, and a click brings it back.
- Filters: Right-click a saved filter to hide its files. Its button is crossed out until you click it again.
- Review: A Merge without AI button next to GitHub's merge button merges straight from the pull request page, with
  the AI co-authors left out of the commit message.

### Fixed

- Filters: Changes to hidden paths and saved filters apply to the open review right away.
- Filters: Typing in a saved filter no longer loses focus when the settings are saved.

## 1.3.0 - 2026-11-18

### Added

- Review: Code in the diff is colored for every language, found from the file name, its first `#!` line or the code
  itself, and each part of a Vue, Svelte or Astro file gets its own language.

### Fixed

- Review: Code colors match GitHub's: variables, operators, methods and properties, and calls with type arguments such
  as `ref<Point | null>()`, which no longer leave the lines after them uncolored.
- Notes: The Show resolved switch, Delete all and the copy button stay on one row, and the copy button is only as wide
  as its label.

## 1.2.1 - 2026-11-18

### Fixed

- Review: Add a token and Change in the review open the PR Sift settings page instead of a blank tab.
- Notes: The copy button in Private notes keeps its width after you copy, so it no longer drops to a new line.
- Review: The pull request state (Merged, Closed, Draft) now updates by itself while the review is open, without a reload.

## 1.2.0 - 2026-11-17

### Added

- Filters: Save the file types and folders you picked as a saved filter in the top bar with Save view.
- Filters: Saved filters start from one click with Backend, Frontend, Tests, Docs and AI examples, and show how many
  files they match in the open pull request.
- Review: The pull request's state, author and avatar, branches, commit count and comment count sit under the title.
  Click a branch to copy it.
- Review: GitHub comment threads show inside the files, under their lines. The comment count opens the conversation and
  the code comments in the review, and each comment jumps to its line.
- Review: A Description button shows the pull request description above the files.
- Review: Approve, request changes or comment from a popover. Merge from a side sheet, with the merge method on the button
  and a dot when checks, reviews or conflicts may block it. Squash merges leave out AI co-authors such as Claude,
  ChatGPT, Gemini and Copilot by default, and remember the people you uncheck.
- Review: With Merge commit or Rebase, the merge sheet lists the co-authors that stay in the history and offers Squash
  instead, since only a squash can leave them out.
- Review: Settings open in a side sheet over the review, starting on GitHub, and every change applies right away. They
  also open from where you need them: the Hidden switch, the saved filter buttons and the co-author list in Merge.
- Review: Open PR Sift automatically, so pull requests open straight in PR Sift. Turn it on from the tip in the review
  or in Settings under Reviewing. Closing the review keeps it closed until the next pull request.
- Review: A token saved in the settings works right away, without reloading GitHub.
- Review: About in Settings shows your version and checks for updates. Restart into a downloaded update from there or
  from the review menu.
- Review: After an update, the review names the new version and links to what’s new.
- Review: The PR Sift toolbar icon shows ↑ when an update is ready and NEW after one is installed. The PR Sift button on
  GitHub shows a dot at the same time.
- Review: New settings carry a small dot in Settings until you use them once.
- Review: Rate PR Sift on the Chrome Web Store from About in Settings.
- Notes: Tooltips name the resolve, edit and delete buttons on a note.

### Changed

- Filters: Presets are now called saved filters and are edited as a list of names and paths instead of JSON. Your
  existing presets stay.
- Review: Settings are grouped by what you want to do in tabs (GitHub, Reviewing, Files, Appearance, About), the same
  on the options page and in the sheet, and save as you change them. The connection shows who you are on GitHub, the
  theme and diff view are picked from small previews, the folder indentation has a live tree, and hidden paths and
  co-authors are chips. "Always hidden" counts the files it hides in the open pull request. A switch in GitHub turns
  the AI co-author list on or off.
- Review: Create a token opens a classic GitHub token named PR Sift with the repo scope checked. It works for
  organization repositories without an approval step, and the review and merge prompts ask for the same token.
- Review: The review menu holds the theme, Settings and Help and feedback. Help and feedback opens About, with what’s
  new, rating, reporting a problem and suggesting an idea.
- Review: On small screens the header keeps to two rows. The top search is gone, since the sidebar has one.
- Review: The Approve popover shows each review type with a short hint.
- Review: The merge dot sits on the corner of the Merge button, and buttons next to a main action have a border so they
  read as buttons.
- Notes: The code a note quotes keeps the diff's colors. "Show resolved in the diff" counts resolved notes, says when
  there are none, and says they show dimmed once it is on.
- Notes: A note shows its lines and buttons on one row and its text below, so it stays readable in narrow windows.
- Notes: Post to GitHub posts in one click and takes the note's colors. Once a note is posted, the button goes away.
- Views: The selected choice in Unified and Split, and in the merge method, is easier to see.
- Security: You add or change the GitHub token on PR Sift's own options page. Inside the review, Settings show the
  connection and open that page, so GitHub's page never holds the token field.
- License: PR Sift is now open source under the MIT license, replacing PolyForm Shield 1.0.0.

### Fixed

- Review: The merge sheet no longer lists the pull request author as their own co-author when some of their commits
  use an email GitHub does not link to them.
- Review: People named Claude, Gemini or Copilot stay checked. The AI list now matches the tools' own addresses and bot
  accounts, a co-author you check back stays checked next time, and merging with the list turned off keeps it as it
  was.
- Views: A file's header stays flush with the top while you scroll, so no code shows above it.
- Security: Descriptions and comments drop SVG and MathML, which could carry a script link.

## 1.1.0 - 2026-11-14

### Added

- Views: Show hidden lines above and below each change, 20 at a time or all at once.
- Review: Ctrl+Z (or ⌘Z) undoes the last viewed change.
- Review: A Viewed menu restores one file, every file in the view, or clears all marks in the pull request.
- Review: The open button on a file jumps to that file inside the pull request on GitHub.
- Tree: Set the indent and turn guide lines on or off in the options.
- Appearance: A Settings item in the review menu opens the options page.

### Changed

- Appearance: The PR Sift button matches GitHub's buttons and follows the page's light or dark background.
- Review: Theme, settings and help share one menu, and progress sits next to the pull request title.
- Tree: Partly viewed folders show a dash instead of a check.

### Fixed

- Review: Pressing Escape in a menu closes the menu, not the whole review.

## 1.0.1 - 2026-11-12

### Fixed

- Tree: Clicking a folder's arrow opens the folder instead of marking it as viewed.

## 1.0.0 - 2026-11-11

The first public release.

### Added

- Notes: Private notes on one or many lines, with an adjustable start and end.
- Notes: A round blue "+" on every diff line, and drag across lines to note a range.
- Notes: Resolve notes to hide them from the diff and from the prompt.
- Notes: Edit and delete notes from the diff or from the Notes list.
- Notes: Post any note to GitHub as a review comment, with a token.
- AI: Copy open notes as one prompt with the code for Claude Code, Codex, Cursor, GitHub Copilot, Claude or ChatGPT.
- Filters: Combine type and change filters, for example only new PHP files.
- Filters: Shift-click a type to hide it on every pull request.
- Filters: Add your own endings such as .blade.php or .test.ts.
- Filters: A "with notes" filter for files that have your notes.
- Filters: Smart categories for tests, migrations, translations, config and CI.
- Tree: A viewed checkbox on every file and folder, and on the whole tree.
- Tree: Expand or collapse any folder and everything inside it.
- Tree: Search opens the tree to the matching files.
- Review: Mark files or whole folders as viewed, with a ring that turns green when you are done.
- Review: Viewed marks follow file content, so files changed by a new push come back.
- Review: Drag the sidebar edge to resize it, double-click to reset.
- Review: A short notice with a Reload button when PR Sift updates.
- Views: Unified or split diffs, for all files or one file.
- Views: Copy a file name, path, diff or only the added lines.
- Appearance: Light, dark or system theme with GitHub colors, and a near-black frame around the files in dark mode.
- Appearance: GitHub-style icons for added, modified, deleted and renamed files.

### Fixed

- Notes: Notes and viewed marks from two tabs no longer overwrite each other.
- Notes: A note on an unchanged line no longer appears twice in split view.
- Notes: Typing in a note is no longer blocked by GitHub shortcuts.
- Notes: A selected range keeps the added and removed colours under it.
- Review: The review opens again after you close it.
- Review: Empty pull requests open without an error.
- Filters: Type and change filters now narrow together instead of adding up.
- Views: Files with quoted names, renamed files and binary files are read correctly.
- Appearance: Small buttons and toggles keep their rounded corners inside GitHub.

### Security

- Security: The background worker only talks to GitHub and only answers PR Sift.
- Security: No known vulnerabilities in the dependencies.
