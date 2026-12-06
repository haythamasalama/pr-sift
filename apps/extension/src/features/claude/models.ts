import type { ClaudeEffort } from '../../lib/types'

export const MODELS: { id: string; label: string; hint: string }[] = [
  { id: 'claude-fable-5-2', label: 'Fable 5.2', hint: 'Most capable' },
  { id: 'claude-opus-5-5', label: 'Opus 5.5', hint: 'Deep review' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', hint: 'Balanced' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', hint: 'Fastest' },
]

export const EFFORTS: { id: ClaudeEffort; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'max', label: 'Max' },
]

export const modelLabel = (id: string) => MODELS.find((m) => m.id === id)?.label ?? 'Default model'
