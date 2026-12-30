import { readFileSync } from 'node:fs'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CODE_THEMES, THEME_STYLES, codeFor, hasPalette } from '../../../src/features/appearance/useAppearance'
import { installChrome } from '../../helpers/chrome'

const css = readFileSync('src/content/themes.css', 'utf8')
const palettes = THEME_STYLES.filter((t) => hasPalette(t.value)).map((t) => t.value)

/** The colours one block of a theme sets by hand. */
function colours(selector: string) {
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

describe('the colour themes', () => {
  it.each(palettes.flatMap((name) => [`.ps-root[data-style='${name}']`, `.ps-root.dark[data-style='${name}']`]))(
    '%s reads well',
    (selector) => {
      const { 'c-paper': paper, ...rest } = colours(selector)
      expect(paper).toBeDefined()
      for (const name of ['c-ink', 'c-quiet', 'c-red', 'c-green', 'c-blue', 'c-purple', 'hl-comment'])
        expect(contrast(rest[name] ?? '#888888', paper!), name).toBeGreaterThanOrEqual(4.5)
    },
  )
})

describe('code colours', () => {
  beforeEach(() => vi.resetModules())

  it('follow the theme unless a set is picked', () => {
    expect(CODE_THEMES[0]).toMatchObject({ value: 'theme', label: 'Same as theme' })
    expect(codeFor('theme', true)).toBe('')
    expect(codeFor('one', true)).toBe('one-dark')
  })

  it('come with a colour theme when it is picked, and can be changed after', async () => {
    const { store } = installChrome()
    store.settings = { themeStyle: 'github', codeTheme: 'one' }
    const { useAppearance } = await import('../../../src/features/appearance/useAppearance')
    const appearance = useAppearance()
    await flushPromises()
    await appearance.setThemeStyle('mono')
    expect(store.settings).toMatchObject({ themeStyle: 'mono', codeTheme: 'one' })
    await appearance.setThemeStyle('nord')
    expect(store.settings).toMatchObject({ themeStyle: 'nord', codeTheme: 'theme' })
    await appearance.setCodeTheme('one')
    expect(store.settings).toMatchObject({ themeStyle: 'nord', codeTheme: 'one' })
  })
})
