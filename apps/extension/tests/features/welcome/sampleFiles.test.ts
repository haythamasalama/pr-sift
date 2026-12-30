import { describe, expect, it } from 'vitest'
import { filterFiles, hideFolder, NO_FILTER, pressType, SAMPLE_FILES } from '../../../src/features/welcome/sampleFiles'

const paths = (filter = NO_FILTER) => filterFiles(filter).map((f) => f.path)

describe('the files to try on', () => {
  it('shows only a clicked type, and everything again on a second click', () => {
    const only = pressType(NO_FILTER, '.php', false)
    expect(paths(only)).toEqual(['app/Order.php', 'app/Invoice.php', 'tests/Order.php'])
    expect(paths(pressType(only, '.php', false))).toHaveLength(SAMPLE_FILES.length)
  })

  it('hides a type and a folder with Shift, and brings them back the same way', () => {
    const hidden = hideFolder(pressType(NO_FILTER, '.json', true), 'tests')
    expect(paths(hidden)).toHaveLength(7)
    expect(paths(hidden).some((p) => p.endsWith('.json') || p.startsWith('tests/'))).toBe(false)
    expect(paths(hideFolder(pressType(hidden, '.json', true), 'tests'))).toHaveLength(SAMPLE_FILES.length)
  })

  it('never keeps a type both shown alone and hidden', () => {
    const only = pressType(NO_FILTER, '.ts', false)
    expect(pressType(only, '.ts', true)).toMatchObject({ only: [], hiddenTypes: ['.ts'] })
    expect(pressType(pressType(only, '.ts', true), '.ts', false)).toMatchObject({ only: ['.ts'], hiddenTypes: [] })
  })
})
