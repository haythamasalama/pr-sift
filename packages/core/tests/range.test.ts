import { describe, expect, it } from 'vitest'
import { parsePatch } from '../src/diff'
import { describeLines, lineText } from '../src/range'

const rows = parsePatch('@@ -1,4 +1,4 @@\n a\n-b\n+c\n d\n@@ -20,2 +20,2 @@\n x\n y')

describe('line ranges', () => {
  it('reads the text of a line and labels a range', () => {
    expect(lineText(rows, 'old', 2)).toBe('b')
    expect(describeLines({ line: 5 })).toBe('Line 5')
    expect(describeLines({ line: 5, startLine: 3 })).toBe('Lines 3–5')
  })
})
