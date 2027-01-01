import { findMatches } from './codeBrowse'
import { anchorOf } from './notes'
import type { DiffRow, Note } from './types'

export interface DiffMatch {
  /** A deleted line has its number in the version before. */
  side: Note['side']
  line: number
  col: number
  text: string
  kind: DiffRow['kind']
  /** Its place in the diff, which puts deleted and added lines in one order. */
  row: number
}

/** Every place in a file's diff with these words: added, deleted and unchanged lines. */
export function findInDiff(rows: readonly DiffRow[], query: string): DiffMatch[] {
  return findMatches(
    rows.map((row) => (anchorOf(row) ? row.text : '')),
    query,
  ).map(({ line: nth, col, text }) => {
    const row = rows[nth - 1]!
    return { ...anchorOf(row)!, col, text, kind: row.kind, row: nth - 1 }
  })
}
