# PR Sift brand

<img src="apps/extension/icons/logo.svg" alt="PR Sift logo" width="72" />

This file describes the brand as the code ships it (December 2026). Every colour, size and file below is read from the code: the site
tokens in `apps/site/src/style.css`, the extension tokens in `apps/extension/src/content/style.css`, the logo in
`apps/site/scripts/build-pages.mjs` and the social cards in `tools/capture/cards.mjs`. Change a value there and here
together.

## Idea

**A funnel over a pull request.** A 200-file change goes in, the 12 files that matter come out. The brand is black
and white, like GitHub's own interface, so the code and the red and green diff colours carry the attention.

Principles:

1. **The diff is the hero.** Red and green lines are the only strong colour, and they always mean removed and added.
2. **Black and white first.** Buttons, the logo and links use ink on paper. There is no brand blue. Colour appears only
   as one flat field behind each core feature on the home page.
3. **Feels like GitHub, is not GitHub.** The extension uses GitHub's own colours so it sits naturally on github.com.
   The site is quieter and its own. Every listing says "Not affiliated with GitHub".
4. **Private by default, in the design too.** No remote fonts, no CDNs, no analytics. Every font and icon is bundled. The one thing read from
   outside is the clips of the welcome and What's new pages, from this repository on GitHub, with a bundled still of each.
5. **Show, don't tell.** Real screenshots and short videos of a real pull request, not illustrations.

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
- On the social cards the logo flips to a white tile with a black funnel, because the card is black.
- Keep clear space of at least a quarter of the tile around it. Smallest size 16 px.
- Don't recolour it, add a gradient, outline it, rotate it or put it on a busy picture.
- Next to the name: the tile, then **PR Sift** in semibold, a gap of about a third of the tile.

## Colour

### Site

| Token            | Light                 | Dark                                 | Use                                              |
| :--------------- | :-------------------- | :----------------------------------- | :----------------------------------------------- |
| `paper`          | `#ffffff`             | `#171716`                            | Page                                             |
| `raised`         | `#f6f6f5`             | `#1f1f1e`                            | Panels, video frames, hover on cards and buttons |
| `well` / hover   | `#ececeb` / `#e2e2e1` | `#292928` / `#333331`                | Secondary buttons, hover on icon buttons         |
| `ink`            | `#1b1b1a`             | `#ececea`                            | Headings, body, primary buttons                  |
| `muted`          | `#5c5c59`             | `#a5a5a1`                            | Descriptions, footer links                       |
| `line`           | `#e2e2e1`             | `#2f2f2d`                            | Borders and dividers                             |
| `add` / `add-bg` | `#1a7f37` / `#e4f6e8` | `#4ade80` / `rgb(74 222 128 / .13)`  | Added lines                                      |
| `del` / `del-bg` | `#cf222e` / `#fdeceb` | `#ff7b72` / `rgb(255 123 114 / .14)` | Removed lines                                    |

- The browser `theme-color` is `#ffffff` in light and `#171716` in dark, and follows the page when the visitor picks a mode.
- Primary button: `ink` background with `paper` text. Secondary: `well` with `ink` text and no border.
- The dark theme is a warm charcoal, never pure black, with no blue tint. A change of grey (`paper`, `raised`, `well`)
  tells areas apart, not a border. `line` stays inside white areas, such as tables and file lists.
- Core features on the home page each sit on their own flat field, with a dark panel of the interface on top. Light fields
  are bright, dark ones are deep and quiet so they don't glare. Don't use these colours for buttons, links or icons, or
  anywhere else on the site.

| Field              | Light     | Dark      |
| :----------------- | :-------- | :-------- |
| Hide the noise     | `#a6f0b5` | `#132e1e` |
| New pushes         | `#ffd04a` | `#362b0e` |
| Pull request list  | `#ffb3d9` | `#38192d` |
| Themes             | `#f3f1ea` | `#262521` |
| Merge (white text) | `#7c4ddb` | `#2a1f49` |
| Ask your AI        | `#9cc8ff` | `#152943` |
| Private notes      | `#ff9f8c` | `#3b221c` |

- The press kit lists three colours: Black `#000000`, White `#ffffff`, Gray `#57606a`.

### Extension

The extension draws inside github.com. Its default **GitHub** theme uses GitHub's Primer colours, listed below. The
other themes are in [Themes](#themes).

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
places GitHub itself uses blue: the add-note button on a diff line, the sidebar resize handle, the branch names under
the title and the progress ring (blue while files are left, `success` green when all are viewed). GitHub's green (the
Button `success` variant, white text from `success-foreground`) is kept for the actions that finish a review, as on
GitHub: Merge and the confirm buttons in the Approve and Merge dialogs. Approve in the top bar is a green outline, so
Merge stays the strongest button.

- `sidebar` (`#ffffff` light, `#010409` dark) is the panel chrome: the top bar, the filter bar and the sidebar. The
  file list sits on `background`, so the chrome and the content read as two layers.
- `selected` (`rgb(212 167 44 / .28)` light, `rgb(187 128 9 / .3)` dark) marks the lines of a note range. It is
  painted over the diff colours, never instead of them.
- In the GitHub theme the radius scale comes from `--radius` (6 px, GitHub's own). Small buttons and toggles get
  4 px, inputs and default buttons 6 px, cards, dialogs and sheets 8 px. Badges and chips use the base radius too, so
  nothing is drawn as a pill except switches and avatars. Don't override corners per component.

### Themes

Settings > Appearance picks a Mode (System, Light, Dark), a Theme and Code colors. Each theme is a block of the same
tokens in `apps/extension/src/content/themes.css`; code colours live in `codethemes.css`. New UI uses the tokens,
so it follows every theme.

| Theme            | Behind the tabs, light / dark        | Look                                                     | Radius |
| :--------------- | :----------------------------------- | :------------------------------------------------------- | :----- |
| GitHub (default) | Cool blue `#edf2f8` / `#060a0f`      | Primer's ink and GitHub blue, the system font            | 8 px   |
| PR Sift          | Neutral grey `#f3f3f3` / `#121315`   | The site's look: black and white, IBM Plex Sans and Mono | 10 px  |
| Minimal          | The page's own `#ffffff` / `#181818` | One surface with thin lines; only what is chosen is grey | 10 px  |
| Soft             | Lavender `#f0edf9` / `#17141f`       | Violet ink and round corners                             | 13 px  |
| Mono             | Firm grey `#e9e9e9` / `#000000`      | Black ink, square corners and a monospace font           | 0      |

The page is plain white in light in every theme. Quiet text keeps at least 7:1 on every ground.

The file icons come in two sets, Catppuccin's (Soft) and the Material Icon Theme's (Material). Soft icons are drawn with the
theme's own hues, so they need no version per theme. Plain keeps lucide's grey file and folder.

PR Sift theme values: lines `#eaeaea`, inputs `#dbdbdb`, surfaces `#eeeeee`, text `#111111` / `#f5f5f5`, muted text
`#4a4a4a` / `#bdbdbd`, emphasis is ink (`#1c1c1c` / `#f0f0f0`).

### Status colours

One colour per meaning, the same in every theme:

| Meaning   | Token         | Where                                                                   |
| :-------- | :------------ | :---------------------------------------------------------------------- |
| New       | `attention`   | The dot beside what an update brought, in the top bar and on the button |
| Needs you | `attention`   | Update ready (dot on the gear and the button), Changed badge on a PR    |
| Stopped   | `destructive` | Reload PR Sift, when the extension was reloaded under the page          |
| State     | `foreground`  | The dot on a filter that is on                                          |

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

| Where                                         | Family                                                                         | Weights       |
| :-------------------------------------------- | :----------------------------------------------------------------------------- | :------------ |
| Site                                          | IBM Plex Sans                                                                  | 400, 500, 600 |
| Site code, the hero diff, numbers in the demo | IBM Plex Mono                                                                  | 400, 500      |
| Social and store cards                        | IBM Plex Sans 500/600 and IBM Plex Mono 500, embedded in the image             |               |
| Extension                                     | The system UI font; IBM Plex Sans in PR Sift and the colour themes             | 400, 500, 600 |
| Extension code                                | `ui-monospace`, SF Mono, Menlo; IBM Plex Mono in PR Sift and the colour themes | 400, 500      |

- Fonts are self-hosted from `@fontsource`. Nothing loads from Google Fonts or any other host. The extension bundles
  its IBM Plex files and adds them with the FontFace API only when a theme that uses them is on.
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

| Element                                                | Radius                                                  |
| :----------------------------------------------------- | :------------------------------------------------------ |
| Logo tile                                              | 22 % of its size                                        |
| Buttons, inputs                                        | 7 px (`rounded-md`), large buttons 10 px (`rounded-lg`) |
| Screenshots, videos, the demo, cards on the brand page | 10 px (`rounded-lg`)                                    |
| Cards and the panels in the core features              | 12 px (`rounded-xl`)                                    |
| Theme switch                                           | Full pill                                               |
| Extension components                                   | Per theme, see [Themes](#themes) (4 px in PR Sift)      |

- Site content width 1152 px (`max-w-6xl`) with 16 px side gutters on phones and 24 px from `sm`.
- Separate sections with space and a change of grey. White cards on `raised` get one soft shadow and no border.

## Imagery

All media is generated from a demo pull request by `tools/capture` (`pnpm --filter @pr-sift/capture capture`),
except the README images, which are made for the Product Hunt page. `pull-list.mjs` there films the pull request list.

| Asset                                            | Size                                                                                                                              | Where                  |
| :----------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- | :--------------------- |
| Screenshots `media/screenshots/*.webp`           | 3200 × 2120                                                                                                                       | Site, docs             |
| Videos `media/videos/*.mp4` with a poster `.jpg` | 1600 × 1000, recorded at 2× and zoomed on the action                                                                              | Site                   |
| README images `media/product-hunt/*.jpg`         | 2540 × 1520, one colour, one short headline and one enlarged piece of the real UI each                                            | README, Product Hunt   |
| Share image `media/og.png`                       | 1200 × 630 at 2×                                                                                                                  | Open Graph and X cards |
| Store promo tiles `media/store/promo-*.png`      | 440 × 280 and 1400 × 560                                                                                                          | Chrome Web Store       |
| Store screenshots `media/store/screenshot-*.png` | 1280 × 800, a two-line diff headline (red old way, green PR Sift way) and one enlarged piece of the real UI, so it stays readable | Chrome Web Store       |

- Show the extension on a real-looking pull request. Every screenshot, video and poster has a light file and a
  `-dark` file (dark ones sit on the Tahoe Dark wallpaper). The site shows the one that matches its theme and only
  loads that one. The README uses the Product Hunt images, the same in both themes. Store images
  alternate dark and light in the PR Sift theme.
- Posters come from the middle of each video, so the still frame shows the feature, not an empty start. The pull request
  list opens on the full list, so its poster is the first frame.
- `pull-list` is dark in both themes, like the panels it sits with. Its `.gif` is the README's copy, on the pink field.
- Browser logos on the site are monochrome (Simple Icons), so no brand colour competes with the diff.

## Motion

- Videos play only while on screen. With reduced motion they don't autoplay and show controls instead.
- The demo file list filters itself in the hero, and its height is fixed so the page never jumps.
- The theme changes instantly, with no animation.
- Smooth scrolling for in-page links.

## Home page

- Order: hero with the live demo, the seven core features, the problem, the smaller features, source code, compare, questions.
- Each fact appears once. A core feature gets one headline, one or two lines and one panel you can click.
- The badge above the headline names the newest thing in the current version. Update it with every release.

## Site header

- One filled button, Add to Chrome, at the end. GitHub is a word in the menu, not an icon next to the button.
- One sun or moon button for light and dark, before Add to Chrome. A first visit follows the device; picking the
  device's own mode again goes back to following it. The live demo and other open tabs follow the choice.

## Site footer

- Columns: Product, Guides, Compare, Resources. The System, Light and Dark switch sits under Resources.
- Bottom row: "Copyright © year Haytham A. Salama. MIT license.", then Privacy Policy, License, X, and the
  author's signature.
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
