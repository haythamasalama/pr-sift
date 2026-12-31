import type { PullTone } from '@pr-sift/core'

export const TONE_DOT: Record<PullTone, string> = {
  success: 'bg-success-fg',
  attention: 'bg-attention',
  danger: 'bg-destructive',
  info: 'bg-emphasis',
  neutral: 'bg-muted-foreground',
}

export const TONE_TEXT: Record<PullTone, string> = {
  success: 'text-success-fg',
  attention: 'text-attention',
  danger: 'text-destructive',
  info: 'text-foreground',
  neutral: 'text-muted-foreground',
}

export const TONE_PILL: Record<PullTone, string> = {
  success: 'bg-add-bg text-success-fg',
  attention: 'bg-attention/15 text-attention',
  danger: 'bg-destructive/10 text-destructive',
  info: 'bg-emphasis/15 text-emphasis',
  neutral: 'bg-muted text-muted-foreground',
}
