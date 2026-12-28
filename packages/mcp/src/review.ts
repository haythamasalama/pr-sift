import type { BridgeFile, BridgeSnapshot } from '@pr-sift/core'
import type { Link, OpenReview } from './link'

export type ReviewFile = BridgeFile & { patch?: string }

export interface Review {
  open: OpenReview
  snapshot: BridgeSnapshot
  files: ReviewFile[]
}

/** Files at the moment they were listed. The hash keeps a later push from marking code nobody listed. */
export interface Selection {
  id: string
  pr: string
  files: { name: string; hash: string }[]
}

const MAX_SELECTIONS = 50
const prName = ({ pr }: OpenReview) => `${pr.owner}/${pr.repo}#${pr.number}`

export function createReviews(link: Link) {
  // A patch belongs to its hash, so only files that changed since the last question are sent again.
  const patches = new Map<string, string>()
  const selections = new Map<string, Selection>()
  let made = 0

  async function read(name?: string): Promise<Review> {
    const open = await link.find(name)
    const snapshot = await link.ask(open, 'snapshot', {})
    const keyOf = (f: BridgeFile) => `${prName(open)}\n${f.filename}\n${f.hash}`
    const missing = snapshot.files.filter((f) => f.hasPatch && !patches.has(keyOf(f)))
    if (missing.length) {
      const loaded = await link.ask(open, 'patches', { files: missing.map((f) => f.filename) })
      for (const f of missing) if (loaded[f.filename] !== undefined) patches.set(keyOf(f), loaded[f.filename]!)
    }
    return { open, snapshot, files: snapshot.files.map((f) => ({ ...f, patch: f.hasPatch ? patches.get(keyOf(f)) : undefined })) }
  }

  function select(review: Review, files: readonly ReviewFile[]): Selection {
    const selection: Selection = {
      id: `s${++made}`,
      pr: prName(review.open),
      files: files.map((f) => ({ name: f.filename, hash: f.hash })),
    }
    selections.set(selection.id, selection)
    if (selections.size > MAX_SELECTIONS) selections.delete(selections.keys().next().value!)
    return selection
  }

  return { read, select, selection: (id: string) => selections.get(id) }
}

export type Reviews = ReturnType<typeof createReviews>
