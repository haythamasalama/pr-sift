import { readFileSync } from 'node:fs'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { CODE_THEMES, THEME_STYLES, codeFor } from '../../../src/features/appearance/useAppearance'
import { installChrome } from '../../helpers/chrome'

const themes = readFileSync('src/content/themes.css', 'utf8')
const codes = readFileSync('src/content/codethemes.css', 'utf8')

/** A colour written in OKLCH, as the screen shows it. */
function fromOklch(l: number, c: number, h: number) {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)]
  const [x, y, z] = [
    (l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    (l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    (l - 0.0894841775 * a - 1.291485548 * b) ** 3,
  ] as const
  const rgb = [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((v) => Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)))
  return `#${rgb
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** What a theme's tokens come to: the shared blocks with its own over them, and veils laid on its page. */
function looks(style: string, dark: boolean) {
  const own = (selector: string) => {
    const start = themes.indexOf(`\n${selector} {`)
    expect(start, selector).toBeGreaterThan(-1)
    return Object.fromEntries(
      [...themes.slice(start, themes.indexOf('}', start)).matchAll(/--([\w-]+): ([^;]+);/g)].map((m) => [m[1]!, m[2]!]),
    )
  }
  const shared = '[data-style]'
  const theme = `[data-style='${style}']`
  // In the order CSS weighs them: what all themes share in dark wins over a theme's own light.
  const states = ['prsift', 'github'].includes(style) ? '' : `[data-style]:where(:not([data-style='prsift'], [data-style='github']))`
  const blocks = [
    '',
    ...(dark ? ['.dark'] : []),
    shared,
    ...(states ? [states] : []),
    theme,
    ...(dark ? [`.dark${shared}`, ...(states ? [`.dark${states}`] : []), `.dark${theme}`] : []),
  ]
  const tokens: Record<string, string> = Object.assign({}, ...blocks.map((block) => own(`.ps-root${block}`)))
  const hex = (name: string): string => {
    const value = tokens[name]!
    const named = /^var\(--([\w-]+)\)$/.exec(value)
    if (named) return hex(named[1]!)
    const veil = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(value)
    const lch = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(value)
    if (lch) return fromOklch(Number(lch[1]), Number(lch[2]), Number(lch[3]))
    if (!veil) return value
    const under = hex('background')
    const mix = [1, 2, 3].map((i) => {
      const below = parseInt(under.slice(i * 2 - 1, i * 2 + 1), 16)
      return Math.round(below + (Number(veil[i]) - below) * Number(veil[4]))
    })
    return `#${mix.map((c) => c.toString(16).padStart(2, '0')).join('')}`
  }
  return hex
}

/** The colours one block sets by hand. */
function colours(css: string, selector: string) {
  const start = css.indexOf(`\n${selector} {`)
  const block = css.slice(start, css.indexOf('}', start))
  return start < 0 ? {} : Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]))
}

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe('code colours', () => {
  const sets = CODE_THEMES.filter((set) => set.value !== 'github').flatMap((set) => [codeFor(set.value, false), codeFor(set.value, true)])

  it.each(sets)('%s reads well', (name) => {
    const set = Object.entries(colours(codes, `.ps-root.ps-root[data-code='${name}']`)).filter(([key]) => key.startsWith('hl-'))
    expect(set.length).toBeGreaterThan(6)
    // The ground that leaves each set the least contrast.
    for (const [key, value] of set) expect(contrast(value, name.endsWith('-dark') ? '#1b1b1a' : '#ffffff'), key).toBeGreaterThanOrEqual(4.5)
    // Any set can be on any theme, and some of their dark pages are a little lighter.
    if (!name.endsWith('-dark')) return
    for (const { value: style } of THEME_STYLES)
      for (const [key, value] of set)
        expect(contrast(value, looks(style, true)('background')), `${key} on ${style}`).toBeGreaterThanOrEqual(4.1)
  })
})

describe('themes', () => {
  it.each([
    ['prsift', false],
    ['prsift', true],
    ['github', false],
    ['github', true],
  ] as const)('%s reads well (dark: %s)', (style, dark) => {
    const hex = looks(style, dark)
    for (const ground of ['background', 'toolbar', 'sidebar', 'popover', 'muted'])
      for (const ink of ['success-fg', 'attention', 'destructive'])
        expect(contrast(hex(ink), hex(ground)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5)
  })

  it.each(THEME_STYLES.flatMap((t) => [[t.value, false] as const, [t.value, true] as const]))(
    '%s keeps its quiet words easy to read (dark: %s)',
    (style, dark) => {
      const hex = looks(style, dark)
      const on = (name: string) => contrast(hex('muted-foreground'), hex(name))
      for (const name of ['background', 'toolbar', 'sidebar', 'accent', 'well', 'chosen', 'field', 'secondary'])
        expect(on(name), `a quiet word on ${name}`).toBeGreaterThanOrEqual(7)
    },
  )

  it.each([false, true])('gives every theme its own tone behind the tabs (dark: %s)', (dark) => {
    const styles = THEME_STYLES.map((t) => t.value)
    expect(new Set(styles.map((style) => looks(style, dark)('toolbar'))).size).toBe(styles.length)
  })

  it.each(THEME_STYLES.flatMap((t) => [[t.value, false] as const, [t.value, true] as const]))(
    '%s keeps its main colour easy to read, as a button and as words (dark: %s)',
    (style, dark) => {
      const hex = looks(style, dark)
      expect(contrast(hex('primary-foreground'), hex('primary')), 'words on it').toBeGreaterThanOrEqual(4.5)
      if (!dark || style !== 'github') expect(contrast(hex('primary'), hex('background')), 'on the page').toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each(THEME_STYLES.flatMap((t) => [[t.value, false] as const, [t.value, true] as const]))(
    '%s keeps its green, red and amber words easy to read, on the page and on the head of a file (dark: %s)',
    (style, dark) => {
      const hex = looks(style, dark)
      for (const ground of ['background', 'muted'])
        for (const ink of ['add-fg', 'del-fg', 'success-fg', 'destructive', 'attention'])
          expect(contrast(hex(ink), hex(ground)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5)
    },
  )

  // A pale grey with nothing round it is hard to tell from the page, so in PR Sift a line has to carry it: firm round a box
  // to tick, thin round a button, softer round a small filter and between the parts of a page.
  it('PR Sift draws a line round its greys', () => {
    const hex = looks('prsift', false)
    const line = (name: string) => contrast(hex(name), hex('background'))
    expect(line('input')).toBeGreaterThanOrEqual(1.4)
    for (const [firmer, softer] of [
      ['input', 'edge'],
      ['edge', 'chip'],
      ['chip', 'toolbar'],
      ['border', 'toolbar'],
    ] as const)
      expect(line(firmer), `${firmer} beside ${softer}`).toBeGreaterThan(line(softer) + 0.03)
  })

  it('PR Sift keeps the number in a badge easy to read, on the page and in a switch', () => {
    for (const dark of [false, true]) {
      const hex = looks('prsift', dark)
      expect(contrast(hex('count-ink'), hex('count')), `dark: ${dark}`).toBeGreaterThanOrEqual(7)
    }
  })

  it.each(THEME_STYLES.map((t) => t.value))('%s has a plain white page in light', (style) => {
    expect(looks(style, false)('background')).toBe('#ffffff')
  })
})

describe('saved looks', () => {
  const load = async (settings: Record<string, string>) => {
    vi.resetModules()
    const { store } = installChrome()
    store.settings = settings
    const { useAppearance } = await import('../../../src/features/appearance/useAppearance')
    const appearance = useAppearance()
    await flushPromises()
    return { store, theme: appearance.themeStyle.value, code: appearance.codeTheme.value, appearance }
  }

  it('offers PR Sift first, then Soft and its colours, and code colours apart from them', async () => {
    const names = THEME_STYLES.map((t) => t.value)
    expect(names[0]).toBe('prsift')
    expect(names.slice(names.indexOf('soft'))).toEqual(['soft', 'catppuccin', 'rose-pine', 'tokyo-night', 'everforest', 'gruvbox'])
    expect([THEME_STYLES.length, CODE_THEMES.length]).toEqual([9, 9])
    // A colour that is both a theme and a set of code colours has one name in the two lists.
    for (const t of THEME_STYLES) {
      const code = CODE_THEMES.find((c) => c.value === t.value)
      if (code) expect(code.label).toBe(t.label)
    }
    const { store, appearance } = await load({ themeStyle: 'github', codeTheme: 'nord' })
    await appearance.setThemeStyle('mono')
    expect(store.settings).toMatchObject({ themeStyle: 'mono', codeTheme: 'nord' })
  })

  it('keeps the code colours of a colour theme that is gone', async () => {
    expect(await load({ themeStyle: 'vitesse', codeTheme: 'theme' })).toMatchObject({ theme: 'prsift', code: 'vitesse' })
    expect(await load({ themeStyle: 'vitesse', codeTheme: 'nord' })).toMatchObject({ theme: 'prsift', code: 'nord' })
    expect(await load({ themeStyle: 'nord', codeTheme: 'theme' })).toMatchObject({ theme: 'tokyo-night', code: 'nord' })
    expect(await load({ themeStyle: 'github', codeTheme: 'theme' })).toMatchObject({ theme: 'github', code: 'github' })
  })

  it.each([
    [
      { themeStyle: 'minimal', codeTheme: 'one' },
      { theme: 'prsift', code: 'catppuccin' },
    ],
    [
      { themeStyle: 'solarized', codeTheme: 'night-owl' },
      { theme: 'tokyo-night', code: 'tokyo-night' },
    ],
    [
      { themeStyle: 'gruvbox', codeTheme: 'ayu' },
      { theme: 'gruvbox', code: 'gruvbox' },
    ],
    [
      { themeStyle: 'mono', codeTheme: 'pierre' },
      { theme: 'mono', code: 'github' },
    ],
    [
      { themeStyle: 'gruvbox', codeTheme: 'solarized' },
      { theme: 'gruvbox', code: 'solarized' },
    ],
  ])('moves a look that is gone to its neighbour and keeps the rest: %o', async (saved, look) => {
    expect(await load(saved)).toMatchObject(look)
  })
})
