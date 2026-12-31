import { anchorOf } from './notes'
import type { DiffRow, Note } from './types'

export interface LineRange {
  start: number
  end: number
}

export function rowIndexOf(rows: DiffRow[], side: Note['side'], line: number): number {
  return rows.findIndex((r) => {
    const a = anchorOf(r)
    return a?.side === side && a.line === line
  })
}

export function lineText(rows: DiffRow[], side: Note['side'], line: number): string {
  return rows[rowIndexOf(rows, side, line)]?.text ?? ''
}

export const startOf = (note: Pick<Note, 'line' | 'startLine'>) => note.startLine ?? note.line

export function describeLines(note: Pick<Note, 'line' | 'startLine'>): string {
  return startOf(note) < note.line ? `Lines ${startOf(note)}–${note.line}` : `Line ${note.line}`
}
