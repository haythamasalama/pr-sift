import { computed, shallowRef, type Ref } from 'vue'
import { anchorOf, parsePatch, type Note, type PrFile, type PrInfo, type PrRef } from '@pr-sift/core'
import type { NewNote } from '../notes/useNotes'
import type { Before } from '../review/useViewed'
import { useAssistantLink, type AssistantHandlers } from './useAssistantLink'

export interface AssistantResult {
  kind: 'viewed' | 'unviewed' | 'files' | 'notes'
  count: number
  reason?: string
  /** The files it is about. */
  files: string[]
}

export interface AssistantOptions {
  enabled: Ref<boolean>
  pr: PrRef
  ready: Ref<boolean>
  files: Ref<PrFile[]>
  info: Ref<PrInfo | null>
  headSha: Ref<string>
  pushWaiting: Ref<boolean>
  notes: Ref<Note[]>
  viewed: Ref<Record<string, string>>
  isViewed: (f: PrFile) => boolean
  isStale: (f: PrFile) => boolean
  setMany: (files: PrFile[], value: boolean) => Promise<unknown>
  restore: (before: Before) => Promise<unknown>
  addNote: (note: NewNote) => Promise<unknown>
  onlyFiles: Ref<ReadonlySet<string> | null>
  /** Opens the merge window, or says why this pull request cannot be merged now. */
  openMerge: (withoutAi: boolean) => string
  goToFile: (name: string) => Promise<unknown>
}

const REASON_LENGTH = 80
const short = (reason?: string) => reason?.trim().slice(0, REASON_LENGTH) || undefined

/** What an assistant may do in a review: read it, tick files, narrow the list, leave private notes and open the merge window. Nothing reaches GitHub. */
export function useAssistant(o: AssistantOptions) {
  const result = shallowRef<AssistantResult | null>(null)
  let last: { before: Before; after: Record<string, string | null> } | null = null

  const byName = computed(() => new Map(o.files.value.map((f) => [f.filename, f])))

  function undo(): number {
    if (!last) return 0
    const { before, after } = last
    last = null
    // A file ticked by hand since then keeps what the person chose.
    const back = Object.fromEntries(Object.entries(before).filter(([name]) => (o.viewed.value[name] ?? null) === after[name]))
    void o.restore(back)
    // The bar holds the only "Show all files" button, so the list cannot stay narrowed without it.
    dismiss()
    return Object.keys(back).length
  }

  const handlers: AssistantHandlers = {
    snapshot: () => ({
      pr: o.pr,
      info: o.info.value,
      headSha: o.headSha.value,
      files: o.files.value.map(({ patch, ...f }) => ({
        ...f,
        hasPatch: Boolean(patch),
        viewed: o.isViewed(f),
        changedSinceViewed: o.isStale(f),
      })),
      notes: o.notes.value,
      pushWaiting: o.pushWaiting.value,
    }),

    patches: ({ files }) =>
      Object.fromEntries(
        files.flatMap((name) => {
          const patch = byName.value.get(name)?.patch
          return patch ? [[name, patch]] : []
        }),
      ),

    async setViewed({ files, viewed, reason }) {
      const targets: PrFile[] = []
      const changed: string[] = []
      let already = 0
      for (const { name, hash } of files) {
        const file = byName.value.get(name)
        if (!file || file.hash !== hash) changed.push(name)
        else if (o.isViewed(file) === viewed) already++
        else targets.push(file)
      }
      if (targets.length) {
        last = {
          before: Object.fromEntries(targets.map((f) => [f.filename, o.viewed.value[f.filename] ?? null])),
          after: Object.fromEntries(targets.map((f) => [f.filename, viewed ? f.hash : null])),
        }
        const names = targets.map((f) => f.filename)
        result.value = { kind: viewed ? 'viewed' : 'unviewed', count: targets.length, reason: short(reason), files: names }
        await o.setMany(targets, viewed)
      }
      return { done: targets.length, already, changed }
    },

    undo: () => ({ restored: undo() }),

    showOnly({ files, reason }) {
      if (!files) {
        showAll()
        return { shown: o.files.value.length }
      }
      const names = files.filter((name) => byName.value.has(name))
      if (!names.length) throw new Error('None of these files are in this pull request.')
      o.onlyFiles.value = new Set(names)
      result.value = { kind: 'files', count: names.length, reason: short(reason), files: names }
      return { shown: names.length }
    },

    async addNotes({ notes }) {
      const failed: string[] = []
      const added: string[] = []
      for (const { file, side, line, startLine, text } of notes) {
        const rows = parsePatch(byName.value.get(file)?.patch ?? '')
        const rowAt = (at: number) =>
          rows.find((row) => {
            // An unchanged line has a number on both sides.
            if (side === 'old' && row.kind === 'ctx') return row.oldNo === at
            const anchor = anchorOf(row)
            return anchor?.side === side && anchor.line === at
          })
        const row = rowAt(line)
        if (!row || (startLine !== undefined && (startLine > line || !rowAt(startLine)))) {
          failed.push(`${file}:${line}`)
          continue
        }
        const { side: noteSide, line: noteLine } = anchorOf(row)!
        const start = startLine !== undefined && startLine < line ? anchorOf(rowAt(startLine)!) : null
        await o.addNote({
          file,
          side: noteSide,
          line: noteLine,
          ...(start?.side === noteSide ? { startLine: start.line } : {}),
          lineText: row.text,
          quote: '',
          text,
        })
        added.push(file)
      }
      if (added.length) result.value = { kind: 'notes', count: added.length, files: [...new Set(added)] }
      return { added: added.length, failed }
    },

    openMerge: ({ withoutAi }) => {
      const reason = o.openMerge(withoutAi)
      return reason ? { opened: false, reason } : { opened: true }
    },

    async openFile({ file }) {
      if (!byName.value.has(file)) return { opened: false }
      await o.goToFile(file)
      return { opened: true }
    },
  }

  const whenReady = Object.fromEntries(
    Object.entries(handlers).map(([name, run]) => [
      name,
      (params: never) => {
        if (!o.ready.value) throw new Error('The review has not loaded yet. Try again in a moment.')
        return (run as (params: never) => unknown)(params)
      },
    ]),
  ) as AssistantHandlers

  useAssistantLink({
    enabled: o.enabled,
    pr: o.pr,
    title: computed(() => o.info.value?.title ?? ''),
    handlers: whenReady,
  })

  const showing = computed(() => o.onlyFiles.value !== null)
  function showAll() {
    o.onlyFiles.value = null
    if (result.value?.kind === 'files') result.value = null
  }
  function toggleOnly() {
    if (showing.value) showAll()
    else if (result.value) o.onlyFiles.value = new Set(result.value.files)
  }
  function dismiss() {
    showAll()
    result.value = null
  }

  return { result, showing, toggleOnly, undo, dismiss }
}
