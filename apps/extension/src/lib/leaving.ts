// Files and folders the reader just marked viewed, shared by the tree and the file list so both animate the same
// change. Anything that disappears for another reason (a filter, a search, a refresh) goes at once.
const marked = new Set<string>()
// Folders above a marked path: they fade too when they empty out.
const above = new Set<string>()
const FORGET_AFTER = 1000

function remember(set: Set<string>, key: string) {
  set.add(key)
  setTimeout(() => set.delete(key), FORGET_AFTER)
}

/** Call just before marking a file or a whole folder viewed. */
export function markLeaving(path: string) {
  remember(marked, path)
  const parts = path.split('/')
  for (let i = 1; i < parts.length; i++) remember(above, parts.slice(0, i).join('/'))
}

/** True when this path, or a folder it sits in, was just marked viewed. */
export function isLeaving(path: string | undefined): boolean {
  if (!path) return false
  if (marked.has(path)) return true
  const parts = path.split('/')
  for (let i = 1; i < parts.length; i++) if (marked.has(parts.slice(0, i).join('/'))) return true
  return false
}

/** True for a tree folder that may empty out because something inside it was marked. */
export const isEmptying = (path: string | undefined) => !!path && above.has(path)

export const anyLeaving = () => marked.size > 0
