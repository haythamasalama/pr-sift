import { loadPart } from '../../lib/injected'
import type { DiffRow } from '../../lib/types'

export interface Highlighter {
  languageFor(filename: string): string | null
  highlightRows(rows: DiffRow[], filename: string): Map<number, string>
  highlightSnippet(code: string, filename: string): string
}

let ready: Highlighter | null = null
let loading: Promise<Highlighter> | null = null

export const highlighterReady = (): Highlighter | null => ready

// highlight.js with all its languages is most of the extension's size, so it is loaded only when a diff or a quote needs colours.
export function loadHighlighter(): Promise<Highlighter> {
  loading ??= (import.meta.env.MODE === 'test' ? import('./highlighter') : loadPart<Highlighter>('highlighter')).then(
    (highlighter) => (ready = highlighter),
    (e: unknown) => {
      loading = null
      throw e
    },
  )
  return loading
}

const escape = (text: string) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)

export const plainSnippet = (code: string) => escape(code)

export async function highlightRows(rows: DiffRow[], filename: string): Promise<Map<number, string>> {
  return (await loadHighlighter()).highlightRows(rows, filename)
}
