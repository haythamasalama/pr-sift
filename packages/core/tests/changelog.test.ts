import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseChangelog } from '../src/changelog'

const SAMPLE = `# Changelog

Each entry starts with the area it touches.

## Unreleased

## 1.2.0 - 2026-12-30

### Added

- Review: A **What's new** page. It opens from \`cart.ts\` and
  the menu.
- AI (beta): Connect Claude Code

### Fixed

- Tree: Version 1.10 no longer hides e.g. a folder.

## 1.1.0 - 2026-12-01

### Changed
`

describe('parseChangelog', () => {
  it('splits each entry into what changed and the rest, and drops releases that say nothing', () => {
    expect(parseChangelog(SAMPLE)).toEqual([
      {
        version: '1.2.0',
        date: '2026-12-30',
        groups: [
          {
            kind: 'Added',
            items: [
              { area: 'Review', title: "A What's new page.", text: 'It opens from cart.ts and the menu.' },
              { area: 'AI (beta)', title: 'Connect Claude Code', text: '' },
            ],
          },
          { kind: 'Fixed', items: [{ area: 'Tree', title: 'Version 1.10 no longer hides e.g. a folder.', text: '' }] },
        ],
      },
    ])
  })

  it('reads every entry of the real file', () => {
    const file = readFileSync(fileURLToPath(new URL('../../../CHANGELOG.md', import.meta.url)), 'utf8')
    const releases = parseChangelog(file)
    const items = releases.flatMap((r) => r.groups.flatMap((g) => g.items))
    expect(items).toHaveLength(file.match(/^- /gm)!.length)
    expect(releases.filter((r) => r.date).every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date))).toBe(true)
    expect(items.every((item) => item.title && !item.title.includes('**'))).toBe(true)
  })
})
