# PR Sift brand

<img src="apps/extension/icons/logo.svg" alt="PR Sift logo" width="72" />

This file describes the brand as the code ships it (31 December 2026). Every colour, size and file below is read from the code: the site
tokens in `apps/site/src/style.css`, the extension tokens in `apps/extension/src/content/style.css`, the logo in
`apps/site/scripts/build-pages.mjs` and the social cards in `tools/capture/cards.mjs`. Change a value there and here
together.

## Idea

**A funnel over a pull request.** A 200-file change goes in, the 12 files that matter come out. The brand is black
and white, like GitHub's own interface, so the code and the red and green diff colours carry the attention.

Principles:

1. **The diff is the hero.** Red and green lines are the only strong colour, and they always mean removed and added.
2. **Black and white first.** Buttons, the logo and links use ink on paper. There is no brand blue. Colour appears only
   as one flat field behind a window of the real interface.
3. **Feels like GitHub, is not GitHub.** The extension uses GitHub's own colours so it sits naturally on github.com.
   The site is quieter and its own. Every listing says "Not affiliated with GitHub".
4. **Private by default, in the design too.** No remote fonts, no CDNs, no analytics. Every font and icon is bundled. The
   one thing the extension reads from outside is the clips of its welcome and What's new pages, from this repository on
   GitHub, with a bundled still of each.
5. **Show, don't tell.** Films of the real extension on a demo pull request, not illustrations. The whole window, always.
6. **Soft and quiet.** Large round corners, neutral greys, a lot of space and few words. One thing to press at a time.

## Name

- **PR Sift**: two words, "PR" in capitals, capital S. "Sift", as in a sieve, not "Shift".
- Never "PRSift", "Pr Sift", "PR-Sift" or "PR sift". In code identifiers: `pr-sift` and `prSift`.
- One line: **Review large GitHub pull requests without the noise.**
- Short: PR Sift is a free Chrome extension for large GitHub pull requests: it hides the noise, brings
  back only what a new push changed, merges without AI co-authors and lets your own AI answer questions about the review.

## Logo

A rounded square tile with a funnel drawn as one stroke.

| Part   | Value                                                                              |
| :----- | :--------------------------------------------------------------------------------- |
| Grid   | 100 × 100                                                                          |
| Tile   | Full size, corner radius 22                                                        |
| Funnel | Path `M22 28h56L57 53v20l-14-7V53L22 28Z`, stroke 8, round caps and joins, no fill |

| File                                                        | Colours                            | Use                                                   |
| :---------------------------------------------------------- | :--------------------------------- | :---------------------------------------------------- |
| `public/brand/pr-sift-logo.svg` (generated)                 | Black tile `#000000`, white funnel | Light backgrounds, press kit                          |
| `public/brand/pr-sift-logo-light.svg` (generated)           | White tile, black funnel           | Dark backgrounds, press kit                           |
| `public/favicon.svg` (generated)                            | Black tile, white funnel           | Browser tab                                           |
| `apps/extension/icons/logo.svg` and `icon-16/32/48/128.png` | Black tile `#000000`, white funnel | Chrome toolbar, extensions page, store                |
| Site header and footer (inline)                             | Tile in `ink`, funnel in `paper`   | Follows the theme: black in light, near white in dark |

- The extension PNGs are rendered from `logo.svg` by `pnpm --filter @pr-sift/capture icons`. Edit the SVG, then run it.
- `icon-new-16/32/48.png` is the toolbar icon while an update waits or brought something new: a dot in `#ffd04a` in the
  corner that the funnel leaves empty. Never a word over the logo.
- On the social cards the logo flips to a white tile with a black funnel, because the card is black.
- Keep clear space of at least a quarter of the tile around it. Smallest size 16 px.
- Don't recolour it, add a gradient, outline it, rotate it or put it on a busy picture.
- Next to the name: the tile, then **PR Sift** in semibold, a gap of about a third of the tile.

## Colour

### Site

| Token            | Light                  | Dark                                 | Use                                                                      |
| :--------------- | :--------------------- | :----------------------------------- | :----------------------------------------------------------------------- |
| `paper`          | `#ffffff`              | `#1a1b1d`                            | Page                                                                     |
| `bar`            | `#f9f9f9`              | `#131416`                            | The footer and the bands between sections                                |
| `well` / hover   | `#fbfbfb` / `#f6f6f6`  | `#222325` / `#2a2b2d`                | Cards and panels, always with a `line` round them                        |
| `badge`          | `#f2f2f2`              | `#2a2b2d`                            | Counts and small round buttons                                           |
| `ink`            | `#000000`              | `#f5f5f5`                            | Headings, body, the black button                                         |
| `muted`          | `#4a4a4a`              | `#bdbdbd`                            | Descriptions, footer links                                               |
| `line`           | `#ebebeb`              | `#29292b`                            | Lines round panels and inside tables                                     |
| `edge`           | `#e6e6e6`              | `#2d2e30`                            | The line round a button                                                  |
| `window-bar`     | `#efefef`              | `#2c2d2f`                            | The browser bar of a window                                              |
| `add` / `add-bg` | `#1a7f37` / `#e6f6ea`  | `#4ade80` / `rgb(74 222 128 / .13)`  | Added lines                                                              |
| `add-word`       | `rgb(47 203 95 / .33)` | `rgb(18 160 63 / .34)`               | Over `add-bg`, the words that changed in the line. `del-word` is its red |
| `del` / `del-bg` | `#c8252f` / `#fdeced`  | `#ff7b72` / `rgb(255 123 114 / .14)` | Removed lines                                                            |

- The browser `theme-color` is `#f9f9f9` in light and `#131416` in dark, and follows the page when the visitor picks a mode.
- Greys are neutral, with no blue, brown or green in them. Dark is a deep grey page on a darker bar, never a warm charcoal.
- One black (white in dark) button on a screen: `ink` with `paper` text. Every other button is `paper` with an `edge` line, so
  it always looks like something to press.
- A thin line tells areas apart, with only a hint of grey.

### Fields

The one flat colour behind a window. The dark ones are deeper versions of the same colour, still easy to recognise.

| Field  | Light     | Dark      |
| :----- | :-------- | :-------- |
| Pink   | `#ffb3d9` | `#7d315b` |
| Yellow | `#ffd04a` | `#755a10` |
| Purple | `#7c4ddb` | `#4b2d8f` |
| Green  | `#a6f0b5` | `#205a37` |
| Coral  | `#ff9f8c` | `#863f32` |
| Blue   | `#9cc8ff` | `#245089` |
| Sand   | `#e9e6db` | `#2e2e2e` |

- Flat colour only: no gradient, pattern, glow or second colour. Never on buttons, links, icons or text.
- Two windows next to each other never share a colour.
- The fields are for the website, posts and films. In the extension only a film stands on one: in the welcome, What's new and
  the changelog. Settings, cards, pictures and the review are on white, black, `#f8f8f8` or `#1a1a1a`, and a grey one always
  has a thin line around it.
- The press kit lists Black `#000000`, White `#ffffff`, Panel `#f3f3f3`, Dark panel `#1a1a1a` and the fields.

### Extension

The extension draws inside github.com. Its **GitHub** theme uses GitHub's Primer colours, listed below. PR Sift's
own, the default, and the others are in [Themes](#themes).

| Token                 | Light                 | Dark                                 |
| :-------------------- | :-------------------- | :----------------------------------- |
| `background`          | `#ffffff`             | `#0d1117`                            |
| `foreground`          | `#1f2328`             | `#f0f6fc`                            |
| `muted-foreground`    | `#59636e`             | `#9198a1`                            |
| `secondary` / `muted` | `#f6f8fa`             | `#212830` / `#151b23`                |
| `accent`              | `#eaeef2`             | `#262c36`                            |
| `border` / `input`    | `#d1d9e0`             | `#3d444d`                            |
| `ring` (focus)        | `#0969da`             | `#1f6feb`                            |
| `emphasis` (blue)     | `#0969da`             | `#1f6feb`                            |
| `primary`             | `oklch(0.205 0 0)`    | `oklch(0.922 0 0)`                   |
| `success`             | `#1f883d`             | `#238636`                            |
| `success-foreground`  | `#ffffff`             | `#ffffff`                            |
| `success-fg`          | `#1a7f37`             | `#3fb950`                            |
| `merged`              | `#8250df`             | `#a371f7`                            |
| `attention`           | `#9a6700`             | `#d29922`                            |
| `destructive`         | `#cf222e`             | `#f85149`                            |
| `add-fg` / `add-bg`   | `#1a7f37` / `#e6ffec` | `#3fb950` / `rgba(46, 160, 67, .15)` |
| `del-fg` / `del-bg`   | `#cf222e` / `#ffebe9` | `#f85149` / `rgba(248, 81, 73, .1)`  |
| `hunk`                | `#ddf4ff`             | `rgba(56, 139, 253, .1)`             |

Syntax colours also follow GitHub (keyword `#cf222e` / `#ff7b72`, entity `#8250df` / `#d2a8ff`, constant `#0550ae` /
`#79c0ff`, string `#0a3069` / `#a5d6ff`, comment `#6e7781` / `#8b949e`, tag `#116329` / `#7ee787`).

In extension code use the shadcn-vue semantic tokens (`bg-background`, `text-muted-foreground`), never raw colours.
`primary` is neutral to match the brand. GitHub's blue (`emphasis`, the Button `emphasis` variant) is kept for the
places GitHub itself uses blue: the sidebar resize handle, the branch names under
the title and the progress ring (blue while files are left, `success` green when all are viewed). GitHub's green (the
Button `success` variant, white text from `success-foreground`) is kept for the actions that finish a review, as on
GitHub: Merge and the confirm buttons in the Approve and Merge dialogs. Approve in the top bar is a green outline, so
Merge stays the strongest button.

- `sidebar` (`#ffffff` light, `#010409` dark) is the panel chrome: the top bar, the filter bar and the sidebar. The
  file list sits on `background`, so the chrome and the content read as two layers.
- `selected` (8% of `foreground`) marks the lines of a note while it is written or pointed at. It is painted over the diff
  colours, never instead of them: an added line stays green, one shade deeper. The numbers of
  a saved note's lines keep that ground, and the code beside them stays as it is.

### Corners and buttons

- Every corner comes from the theme's `--radius`: PR Sift 10 px, GitHub 8, Soft and its siblings 13, Mono 0. Buttons, inputs and
  cards take it whole. Small buttons (28 px high and less), chips and menu rows take it minus `--radius-step`, so PR Sift's are 8.
  Something smaller than that, such as a checkbox, takes `min(var(--radius), 4px)`, so it is square in Mono too.
- The page beside the sidebar is the largest shape, so it has the roundest corners: `--page-radius`, the theme's `--radius` plus
  10 px. Mono keeps it square.
- A fixed corner never goes on a control. `tests/components/corners.test.ts` fails when one does. Only counts, dots, labels,
  avatars and switches are round.
- Every button is `components/ui/button`, never the browser's own. A window has one filled button, the thing it is for. The rest
  are `outline`, and an icon that repeats on every row is `ghost`. One that can't be pressed yet keeps its line and goes quiet.
- A hint is a `title`, and `components/Hints.vue` draws it under its button in the theme's `--tooltip`. It never covers the button,
  and never repeats a name in full view. A reason goes on a second line.
- A choice between a few views (Open, Resolved, All) is the grey track with a white piece, `TRACK` in `components/controls.ts`.
- A window over the review is 720 by 540 px: its name and close button in a 52 px head, and its buttons at the foot.

### Themes

Settings > Appearance picks a Mode (System, Light, Dark), a Theme and Code colors. Each theme is a block of the same
tokens in `apps/extension/src/content/themes.css`; code colours live in `codethemes.css`. New UI uses the tokens,
so it follows every theme.

| Theme             | Behind the tabs, light / dark   | Look                                                                          | Radius |
| :---------------- | :------------------------------ | :---------------------------------------------------------------------------- | :----- |
| PR Sift (default) | Pale grey `#f9f9f9` / `#131416` | Black ink, thin lines and thin icons, Inter                                   | 10 px  |
| GitHub            | Cool blue `#edf2f8` / `#060a0f` | Primer's ink and GitHub blue, the system font                                 | 8 px   |
| Soft              | Lavender `#f0edf9` / `#17141f`  | Violet ink and round corners                                                  | 13 px  |
| Mono              | Pale sage `#f4f8f5` / `#101311` | Near-black ink, square corners, thin lines, a calm green and a monospace font | 0      |

Soft has five siblings: the same shape, font and lightness, turned to another hue. In light they are Soft's own values with
their hue changed, so contrast stays the same. In dark each stands on its palette's own ground, a shade deeper where the code
colours need it.

| Theme       | Behind the tabs, light / dark    | Main colour, light / dark          |
| :---------- | :------------------------------- | :--------------------------------- |
| Catppuccin  | Lilac `#f5ebf7` / `#11111b`      | Mauve `#7a2fd6` / `#cba6f7`        |
| Rosé Pine   | Rose cream `#f9ece7` / `#13111d` | Rose `#96405b` / `#ebbcba`         |
| Tokyo Night | Indigo `#dfe5fc` / `#13141d`     | Cyan `#006a8e` / `#7dcfff`         |
| Everforest  | Moss `#e8f3e4` / `#171b1d`       | Green `#3c6636` / `#a7c080`        |
| Gruvbox     | Paper `#f9eed6` / `#141617`      | Burnt orange `#944010` / `#fe8019` |

The page is plain white in light in every theme. Quiet text keeps at least 7:1 on every ground. In PR Sift a grey never stands
alone: a line (`--edge`) runs round everything that is pressed, a softer one (`--chip`) round the small filters, and what is
chosen is white inside a line, or the palest grey where the ground is white (`ps-chosen`, for every list and menu). The tab of
the open review has the only shade: a faint one round it (`--tab-shade`) and where the bar ends (`--bar-shade`), the same in
every theme but Mono, whose square tabs take a thin line instead. Cards, buttons and chips have none.
Every bare number is a `CountBadge`; PR Sift keeps the ones that are not chosen pale (`--count`). A viewed box in the tree is
the primary colour at 65 percent, one step lighter than the box on the file.

A chip that is chosen keeps the page's ground and takes its own colour (`--hue`) in its line, its name and its count: `add-fg`
for added, `attention` for modified, `del-fg` for deleted, the primary colour for a file type. One that is always hidden is crossed out in
`destructive`, with a closed eye. A draft is `attention`, and the branch being merged is `--branch`: blue where the theme is
black, white or GitHub's, the theme's own colour elsewhere. Colour stays in lines and words, never in a filled row.

The file icons come in two sets, Catppuccin's (Soft) and the Material Icon Theme's (Material). Soft icons are drawn with the
theme's own hues, so they need no version per theme. Plain keeps lucide's grey file and folder.

PR Sift theme values: page lines and small filters `#ebebeb`, buttons, switches and search `#e6e6e6`, boxes to tick `#d8d8d8`,
badges that are not chosen `#f2f2f2`, surfaces `#fcfcfc`, text `#000000` / `#f5f5f5`, muted text `#4a4a4a` / `#bdbdbd`,
emphasis is ink (`#1c1c1c` / `#f0f0f0`). Its icons have a 1.6 px stroke in full ink; the other themes keep 2 px.

### Status colours

One colour per meaning, the same in every theme:

| Meaning   | Token         | Where                                                                       |
| :-------- | :------------ | :-------------------------------------------------------------------------- |
| New       | `attention`   | The dot beside what an update brought, in the top bar and on the button     |
| Needs you | `attention`   | Update ready (dot on the gear and the button), Changed badge on a PR        |
| Stopped   | `destructive` | Reload PR Sift, when the extension was reloaded under the page              |
| Connected | `success-fg`  | The dot on the MCP button and in its settings; `destructive` when it is not |
| State     | `foreground`  | The dot on a filter that is on                                              |

### The PR Sift button and the toolbar menu

Both sit outside the review, on GitHub's page and in the browser, so they keep one look whatever theme is picked.

- The button is a pill: the funnel without its tile, then **PR Sift**, near white on `#1b1b1a`. On GitHub's dark page it
  turns over. The glow is a ring outside the pill. It plays three times and stops.
- One line at most when the pointer rests on it. A dot in amber means there is something new.
- The menu is soft cards on a quiet grey frame, 11 px corners, no lines between them. It follows the system's light or dark.

### Social cards

Black background, white text, GitHub's dark diff colours: removed `#f85149` on `rgb(248 81 73 / .17)`, added
`#3fb950` on `rgb(46 160 67 / .2)`, subtitle `#8b949e`.

## Type

| Where                                         | Family                                                                     | Weights       |
| :-------------------------------------------- | :------------------------------------------------------------------------- | :------------ |
| Site                                          | IBM Plex Sans                                                              | 400, 500, 600 |
| Site code, the hero diff, numbers in the demo | IBM Plex Mono                                                              | 400, 500      |
| Social and store cards                        | IBM Plex Sans 500/600 and IBM Plex Mono 500, embedded in the image         |               |
| Extension                                     | The system UI font; Inter in PR Sift; IBM Plex Sans on PR Sift's own pages | 400, 500, 600 |
| Extension code                                | `ui-monospace`, SF Mono, Menlo                                             | 400, 500      |

- Fonts are self-hosted from `@fontsource`. Nothing loads from Google Fonts or any other host. The extension bundles
  Inter and IBM Plex Sans and adds each with the FontFace API only where it is used: Inter for the PR Sift theme, Plex for its
  own pages and cards.
- Headings are semibold (600) with tight tracking. Nothing heavier than 600.
- The extension UI is 13 px, like GitHub.

## The diff headline

The signature move of the brand: a headline written as a two-line diff.

```
− Scroll 214 changed files.
+ Review the 12 that matter.
```

- Mono, weight 500, red line on top, green line below, each line kept on one line at every width.
- Used in the site hero, the social image and the store images. Keep the numbers concrete.

## Shape and space

| Element                                                | Radius                                                     |
| :----------------------------------------------------- | :--------------------------------------------------------- |
| Logo tile                                              | 22 % of its size                                           |
| The colour behind a window, the comparison, the footer | 32 px, 22 to 24 px on phones                               |
| Feature cards                                          | 24 px                                                      |
| Windows, large buttons                                 | 14 px, windows 9 px on phones                              |
| Small buttons                                          | 9 or 10 px: the outer corner minus the gap                 |
| Extension components                                   | Per theme, see [Corners and buttons](#corners-and-buttons) |

- Site content is 1200 px wide.
- Separate sections with space. Only the windows have a shadow.

## Imagery

### The window

Every picture of PR Sift, on the site, in a post or in a video, is made the same way:

1. **The whole window**, with all four sides in view. Never cut off, zoomed, tilted or squeezed. When the text gets too
   small, film a smaller window instead of cropping a large one.
2. **On one flat field** from the table above, with the same space on every side.
3. **A plain browser bar** on top: three dots, the address, and the PR Sift tile at the end.
4. **The real extension in the PR Sift theme**, on a demo pull request in `acme/storefront`. Never a drawing of it, and never
   a real company, person or private repository.
5. **Room to breathe**: fold what the picture is not about, so few filters and files show, and no word is cut.
6. **A light and a dark take** wherever the page can be both.

| Window  | Size       | Films                              |
| :------ | :--------- | :--------------------------------- |
| Wide    | 1180 × 700 | list, pulls, filter, copy, img, ai |
| Medium  | 1060 × 740 | hide                               |
| Small   | 900 × 720  | note                               |
| Compact | 820 × 740  | push, merge                        |

Films are recorded at 2×, 30 frames a second, 8 to 14 seconds, with one large pointer and no sound. They tell one thing: the
start, one action, the result, then a rest of about two seconds.

### Social posts and videos

The same window on the same field, so a post and the site look like one thing.

- White or black background, or one field over the whole picture. IBM Plex Sans 600 for the title, one short line. No
  more than one line of small text.
- Links and calls to action are black or white, never a field colour.
- The logo is the tile alone, small, in a corner. It never sits on top of the window.
- The diff headline can replace the title: one red line, one green line.
- Show only what is released. When the look of the extension changes, film again: an old look is never reused.

### Files

`pnpm capture` builds the extension and makes everything below that is marked generated. The scripts are in `tools/capture`.

| Asset                                            | Size                                                                                     | Where                  | Made by                      |
| :----------------------------------------------- | :--------------------------------------------------------------------------------------- | :--------------------- | :--------------------------- |
| Films `media/films/<name>-<theme>.mp4`           | The window at 2×                                                                         | Site                   | `films.mjs`, `pull-list.mjs` |
| Stills `media/stills/<name>-<theme>.webp`        | 720 to 2640 wide                                                                         | Site, press kit        | `films.mjs stills`           |
| README film `media/videos/pull-list.gif`         | 1200 × 884, on the pink field                                                            | Posts                  | `pull-list.mjs readme`       |
| Share image `media/og.png`                       | 1200 × 630 at 2×                                                                         | Open Graph and X cards | `cards.mjs`                  |
| README images `media/readme/*.jpg`               | 2540 × 1520, one colour, one short headline and one enlarged piece of the real UI each   | README                 | By hand                      |
| Store promo tiles `media/store/promo-*.png`      | 440 × 280 and 1400 × 560                                                                 | Chrome Web Store       | By hand                      |
| Store screenshots `media/store/screenshot-*.png` | 1280 × 800, a headline of a few words on calm grey `#f5f5f5`, one large piece of real UI | Chrome Web Store       | By hand                      |

- Browser logos on the site are monochrome (Simple Icons), so no brand colour competes with the diff.

## Motion

- Short and soft: 160 ms for a hover, `cubic-bezier(0.2, 0, 0, 1)`.
- Films play only while on screen, and each has a pause button. With reduced motion they wait for a press.
- A grey skeleton holds the place of a film until it is ready. Never the word "Loading".
- The theme changes at once, with no animation.
- Smooth scrolling for in-page links.

## Website

### Menu

A short group in the middle, 16 px below the top edge (12 px on phones), with clear space between it and the page. It stays
there while the page scrolls. In it: the logo, the name PR Sift, then What's new, Changelog, and Add to Chrome as the only
black button. Nothing else goes in it, and no lines between its items. The version is not in it: it is a small label beside
the name in the footer.

- At the top of a page it has no ground of its own. Once the page moves, a clear sheet comes in under it: `--glass`, white in
  light and dark grey in dark, with a blur behind it and a soft shade. Never a grey box, never a line around it.
- Corner 26 px, 18 px for what is inside it, drawn as smooth corners (`corner-shape: squircle`) where the browser can.
- One quiet mark (`--glass-mark`) sits on the page you are on and slides to the link you point at or press. No green or other
  colour in the menu.
- On phones Add to Chrome leaves the menu and stays in the hero.

The theme switch is in the footer, under Project: device, light and dark, as three icons on a grey track with white under the
choice. A first visit follows the device. The live demo and other open tabs follow the choice.

### Home page

- Order: hero with the live demo, What's new, features, the small things, comparison, source code, questions.
- **What's new is the most important section.** It shows the newest release first, then what came before it.
- The badge above the headline is the version and "See what's new".
- What's new and the features are stories told by scrolling: one window stays in view on a full band of colour, and the page
  beside it moves it on: the pointer goes to a button, presses it, and the screen answers. The window is the real
  extension as markup, so it is sharp at every size and follows light and dark.
- The small things and the themes are lists of large names. The one in the middle of the screen is shown in the window.
- Themes are never shown as tiles, and never light and dark at once: all of them take the mode of the page.
- Comparison, source code and questions stay calm: no colour, nothing moves.
- With reduced motion nothing moves by itself: every step stands still beside its words.
- Each fact appears once. A feature gets one headline, one line and one window.

### What's new and Changelog

- `/whats-new/` tells the releases worth a story. The newest is told by scrolling, like the home page. The ones before it have a
  film each, what it does and where to find it.
- `/changelog/` lists every version by month. A big release gets a title, a film and short points with icons. Fixes sit
  together under Smaller changes. The words come from `CHANGELOG.md`, and are in English.
- With every release, add its entry on top of `apps/site/scripts/releases.mjs`. The build stops when one is missing.

### Footer

- One rounded grey panel: a last Add to Chrome, then four short columns, Product, Guides, Compare and Project.
- Bottom row: "Copyright © year Haytham A. Salama. MIT license.", then Privacy Policy, License, X, and the author's
  signature.
- The signature is pure black `#000` in light and pure white `#fff` in dark, 44 × 22 px, linking to
  [haythamasalama.me](https://haythamasalama.me/). It never takes the theme's ink colour or a hover colour.

## Voice

Short and plain. Say what the reviewer gets, not how it is built.

- Lead with the outcome and a real number: "a 200-file change becomes the 12 files that matter".
- Name the AI tools in this order: Claude Code, Codex, Cursor, GitHub Copilot, Claude, ChatGPT. Never list them in the
  Chrome Web Store description: the store rejected that list as keyword spam (Yellow Argon), so say "coding assistant".
- Privacy is the promise and must stay true: your code stays in your browser, PR Sift talks only to GitHub, no
  account, no server, no analytics.
- Always say "Not affiliated with GitHub" in store and press text.
- No superlatives, no exclamation marks. Emoji only in the README's short bullet lists.
- Sentence case for headings and buttons. Use the same feature names everywhere: Private notes, Smart filters, Viewed,
  Split and Unified.

## License and author

- MIT: free and open source. Anyone may use, change and share it, as long as the copyright notice stays.
- Author: Haytham A. Salama, [haythamasalama.me](https://haythamasalama.me/), X
  [@haythamasalama](https://x.com/haythamasalama).
- Spell the name "Haytham A. Salama" everywhere: README, `package.json`, the license, the site and the store.
