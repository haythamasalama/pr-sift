import { frontFile } from '@pr-sift/core'
import type { CodeTree } from './source'

/** What the main pane shows: one file, or every file below a folder. An empty folder path is the whole repository. */
export interface Place {
  kind: 'file' | 'folder'
  path: string
  /** A line to scroll to and light up. */
  line?: number
  /** A heading of a Markdown file to scroll to, as its link names it. */
  heading?: string
}

/** Where a repository opens: the file or folder its page was on, or else its README. */
export function firstPlace(tree: CodeTree): Place {
  if (tree.path) {
    if (tree.files.some((f) => f.filename === tree.path)) return { kind: 'file', path: tree.path }
    if (tree.files.some((f) => f.filename.startsWith(tree.path + '/'))) return { kind: 'folder', path: tree.path }
  }
  const front = frontFile(tree.files)
  return front ? { kind: 'file', path: front } : { kind: 'folder', path: '' }
}
