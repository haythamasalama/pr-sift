import type { Note, PrFile, PrInfo, PrRef } from './types'

/**
 * What the MCP server and the extension say to each other over a WebSocket on this computer. Every assistant session
 * starts its own server, so each takes the first free port of the list and the extension looks at all of them.
 */
export const BRIDGE_PORTS = [47821, 47822, 47823, 47824, 47825, 47826]
export const BRIDGE_VERSION = 1

export type BridgeFile = Omit<PrFile, 'patch'> & { hasPatch: boolean; viewed: boolean; changedSinceViewed: boolean }

export interface BridgeReview {
  id: string
  pr: PrRef
  title: string
  /** When this review was last looked at, so "this pull request" means the one in front. */
  seenAt: number
}

export interface BridgeSnapshot {
  pr: PrRef
  info: PrInfo | null
  headSha: string
  files: BridgeFile[]
  notes: Note[]
  /** Newer commits were pushed and the review still shows the version before them. */
  pushWaiting: boolean
}

export type BridgeNote = Pick<Note, 'file' | 'side' | 'line' | 'startLine' | 'text'>

export interface BridgeMethods {
  snapshot: { params: Record<string, never>; result: BridgeSnapshot }
  patches: { params: { files: string[] }; result: Record<string, string> }
  setViewed: {
    params: { files: { name: string; hash: string }[]; viewed: boolean; reason?: string }
    result: { done: number; already: number; changed: string[] }
  }
  undo: { params: Record<string, never>; result: { restored: number } }
  showOnly: { params: { files: string[] | null; reason?: string }; result: { shown: number } }
  addNotes: { params: { notes: BridgeNote[] }; result: { added: number; failed: string[] } }
  /** Opens the merge window. Only the person can press Merge in it. */
  openMerge: { params: { withoutAi: boolean }; result: { opened: boolean; reason?: string } }
  openFile: { params: { file: string }; result: { opened: boolean } }
}

export type BridgeMethod = keyof BridgeMethods

/** From the server to the extension. */
export type ServerMessage =
  | { type: 'hello'; version: number; proof: string; key?: string }
  | { type: 'ping' }
  | { type: 'request'; id: number; review: string; method: BridgeMethod; params: unknown }

/** From the extension to the server. */
export type ExtensionMessage =
  | { type: 'hello'; version: number; nonce: string; paired: boolean }
  | { type: 'reviews'; reviews: BridgeReview[] }
  | { type: 'pong' }
  | { type: 'answer'; id: number; result?: unknown; error?: string }
