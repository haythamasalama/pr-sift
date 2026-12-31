import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CARD_HEAD, CARD_TOP } from '../../src/components/controls'
import { buttonVariants } from '../../src/components/ui/button'

const SRC = join(import.meta.dirname, '../../src')
/** Pages and pictures with a look of their own, whatever theme is picked. */
const OWN_LOOK = /^(features[\\/](welcome|news|launcher)|options|welcome|whats-new)[\\/]/

describe('corners', () => {
  // Read from the host the scale is always 6 px, which gave every small button the same corners in every theme.
  it('declares the scale again where a theme sets its radius', () => {
    const css = readFileSync(join(SRC, 'content/style.css'), 'utf8')
    const root = css.match(/\n\.ps-root \{\n([^}]*--radius-md[^}]*)\}/)?.[1] ?? ''
    for (const step of ['sm', 'md', 'lg', 'xl']) expect(root).toContain(`--radius-${step}: `)
    expect(root).toMatch(/--radius-md: calc\(var\(--radius\) - var\(--radius-step/)
  })

  it('takes the corners of every button from the theme', () => {
    for (const size of ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'] as const)
      expect(buttonVariants({ size })).toMatch(/rounded-(lg|md|\[min\(var\(--radius-md\),\d+px\)\])/)
  })

  // The card is cut at its own corners, and those are gone once its top has scrolled away.
  it('keeps the round corners of a file header while it is stuck at the top', () => {
    expect(CARD_TOP).toMatch(/sticky.*bg-background/)
    expect(CARD_HEAD).toMatch(/(^| )rounded-t-xl /)
    for (const card of ['features/diff/FileCard.vue', 'features/code/CodeCard.vue'])
      for (const shape of ['CARD_TOP', 'CARD_HEAD']) expect(readFileSync(join(SRC, card), 'utf8').split(shape)).toHaveLength(3)
  })

  it('puts no fixed corner on anything in the review', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(vue|ts)$/.test(f) && !OWN_LOOK.test(f))
    const fixed = files.flatMap((f) =>
      [...readFileSync(join(SRC, f), 'utf8').matchAll(/rounded(?:-[a-z]+)?-\[\d[^\]]*\]/g)].map((m) => `${f}: ${m[0]}`),
    )
    expect(fixed).toEqual([])
  })
})
