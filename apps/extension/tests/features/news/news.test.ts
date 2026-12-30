import { describe, expect, it } from 'vitest'
import { NEWS, newsFor } from '../../../src/features/news/news'
import { TAB_OF } from '../../../src/features/settings/sections'
import { seenAllBut } from '../../helpers/news'

const names = (...args: Parameters<typeof newsFor>) => newsFor(...args).map((item) => item.id)

describe('news', () => {
  it('lists what came after the version a person started from', () => {
    expect(names({ newsFrom: '1.9.0' }, '1.11.0')).toEqual(expect.arrayContaining(['pulls', 'ai']))
    expect(names({ newsFrom: '1.10.1' }, '1.11.0')).toContain('ai')
    expect(names({ newsFrom: '1.10.1' }, '1.11.0')).not.toContain('pulls')
    expect(names({ newsFrom: '1.11.0' }, '1.11.0')).toEqual([])
  })

  it('leaves out what was seen, and the AI connection for whoever already has it', () => {
    expect(names({ newsFrom: '1.9.0', newsSeen: seenAllBut('ai') }, '1.11.0')).toEqual(['ai'])
    expect(names({ newsFrom: '1.9.0', settings: { assistantAccess: true } }, '1.11.0')).not.toContain('ai')
  })

  it('gives each entry its own id, a short name and somewhere to go', () => {
    expect(new Set(NEWS.map((item) => item.id)).size).toBe(NEWS.length)
    for (const item of NEWS) {
      expect(item.name.length).toBeLessThanOrEqual(22)
      if ('settings' in item.action) expect(TAB_OF[item.action.settings]).toBeDefined()
      else expect(item.action.href).toMatch(/^https:\/\/github\.com\//)
    }
  })
})
