export interface PrRef {
  owner: string
  repo: string
  number: number
}

export interface PrFile {
  filename: string
  status: string
  additions: number
  deletions: number
  patch?: string
  hash: string
  blob_url: string
  /** The path before a rename. */
  previous?: string
  /** Its content changed, and GitHub sent none or only a part of it: a binary file, or one too large. */
  unread?: true
}

export type PrState = 'open' | 'draft' | 'merged' | 'closed'

export interface PrInfo {
  title: string
  author?: string
  authorAvatar?: string
  base?: string
  head?: string
  commits?: number
  /** How many files GitHub says it changes, which can be more than it lists. */
  changedFiles?: number
  state?: PrState
  /** Empty when the pull request has no description, and absent when that could not be read. */
  descriptionHtml?: string
}

export type Via = 'session' | 'api'

export interface DiffRow {
  kind: 'add' | 'del' | 'ctx' | 'hunk' | 'note'
  oldNo: number | ''
  newNo: number | ''
  text: string
}

export interface TreeNode {
  name: string
  path: string
  count: number
  dirs: TreeNode[]
  files: PrFile[]
}

export const prKey = (pr: PrRef | null) => (pr ? `${pr.owner}/${pr.repo}#${pr.number}` : '')

export interface Note {
  id: string
  file: string
  side: 'new' | 'old'
  line: number
  startLine?: number
  lineText: string
  quote: string
  text: string
  createdAt: number
  postedUrl?: string
  resolved?: boolean
}
