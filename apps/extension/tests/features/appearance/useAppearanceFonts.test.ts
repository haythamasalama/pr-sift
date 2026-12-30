import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { installChrome } from '../../helpers/chrome'

const installThemeFont = vi.fn()
vi.mock('../../../src/lib/fonts', () => ({ installThemeFont }))

describe('useAppearance fonts', () => {
  beforeEach(() => {
    vi.resetModules()
    installThemeFont.mockClear()
  })

  const load = async (themeStyle: string) => {
    const { store } = installChrome()
    store.settings = { themeStyle }
    const { useAppearance } = await import('../../../src/features/appearance/useAppearance')
    const appearance = useAppearance()
    await flushPromises()
    return appearance
  }

  it('skips the bundled font for themes that do not use it', async () => {
    await load('github')
    expect(installThemeFont).not.toHaveBeenCalled()
  })

  it('adds the font for the PR Sift theme, saved or picked', async () => {
    await load('prsift')
    expect(installThemeFont).toHaveBeenCalled()
    installThemeFont.mockClear()
    const appearance = await load('mono')
    expect(installThemeFont).not.toHaveBeenCalled()
    await appearance.setThemeStyle('prsift')
    expect(installThemeFont).toHaveBeenCalled()
  })
})
