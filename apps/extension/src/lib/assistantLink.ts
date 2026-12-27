import type { PrRef } from '@pr-sift/core'

export const REVIEW_PORT = 'review'
/** How many assistants are connected, for the settings to show. */
export const LINK_COUNT = 'assistantLinks'
/** The key of the server this extension trusts, kept from the first connection. */
export const LINK_KEY = 'assistantKey'

/** From an open review to the worker. */
export type ReviewMessage =
  { type: 'open'; pr: PrRef; title: string; seen: boolean } | { type: 'answer'; id: string; result?: unknown; error?: string }

/** From the worker to an open review. */
export interface ReviewRequest {
  id: string
  method: string
  params: unknown
}
