import { readFileSync } from 'node:fs'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { CODE_THEMES, THEME_STYLES, codeFor } from '../../../src/features/appearance/useAppearance'
import { installChrome } from '../../helpers/chrome'

const themes = readFileSync('src/content/themes.css', 'utf8')
const codes = readFileSync('src/content/codethemes.css', 'utf8')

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
  })
})

describe('the PR Sift theme', () => {
  it.each([".ps-root[data-style='prsift']", ".ps-root.dark[data-style='prsift']"])('%s reads well', (selector) => {
    const c = colours(themes, selector)
    for (const ground of ['background', 'toolbar', 'sidebar', 'popover'])
      for (const ink of ['foreground', 'muted-foreground', 'success-fg', 'attention', 'destructive'])
        expect(contrast(c[ink]!, c[ground]!), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5)
    for (const fill of ['accent', 'well'])
      expect(contrast(c['muted-foreground']!, c[fill]!), `a quiet word on ${fill}`).toBeGreaterThanOrEqual(4.5)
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

  it('offers five themes, and code colours apart from them', async () => {
    expect(THEME_STYLES.map((t) => t.value)).toEqual(['prsift', 'github', 'minimal', 'soft', 'mono'])
    const { store, appearance } = await load({ themeStyle: 'github', codeTheme: 'one' })
    await appearance.setThemeStyle('mono')
    expect(store.settings).toMatchObject({ themeStyle: 'mono', codeTheme: 'one' })
  })

  it('keeps the code colours of a colour theme that is gone', async () => {
    expect(await load({ themeStyle: 'nord', codeTheme: 'theme' })).toMatchObject({ theme: 'prsift', code: 'nord' })
    expect(await load({ themeStyle: 'nord', codeTheme: 'one' })).toMatchObject({ theme: 'prsift', code: 'one' })
    expect(await load({ themeStyle: 'github', codeTheme: 'theme' })).toMatchObject({ theme: 'github', code: 'github' })
  })
})
