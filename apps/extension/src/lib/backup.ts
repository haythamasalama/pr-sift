import type { Note } from './types'

type Marks = Record<string, string>
type Data = Record<string, unknown>

export interface Counts {
  notes: number
  viewed: number
}

const APP = 'pr-sift'
const FORMAT = 1
const NOTES = 'notes:'
const VIEWED = 'viewed2:'

// Only what the person made. The token and the assistant's key are secrets, so they never go into a file.
const isKept = (key: string) => key === 'settings' || key === 'pullView' || key.startsWith(NOTES) || key.startsWith(VIEWED)
const isObject = (value: unknown): value is Data => typeof value === 'object' && value !== null && !Array.isArray(value)
const isNote = (value: unknown): value is Note =>
  isObject(value) && typeof value.id === 'string' && typeof value.text === 'string' && typeof value.file === 'string'
const isValid = (key: string, value: unknown) =>
  key.startsWith(NOTES)
    ? Array.isArray(value) && value.every(isNote)
    : isObject(value) && (!key.startsWith(VIEWED) || Object.values(value).every((hash) => typeof hash === 'string'))

export function countOf(data: Data): Counts {
  const counts = { notes: 0, viewed: 0 }
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith(NOTES)) counts.notes += (value as Note[]).length
    else if (key.startsWith(VIEWED)) counts.viewed += Object.keys(value as Marks).length
  }
  return counts
}

export async function createBackup(): Promise<{ text: string; counts: Counts }> {
  const stored = await chrome.storage.local.get(null)
  const data = Object.fromEntries(Object.entries(stored).filter(([key]) => isKept(key)))
  const { version } = chrome.runtime.getManifest()
  const text = JSON.stringify({ app: APP, format: FORMAT, version, exportedAt: new Date().toISOString(), data }, null, 2)
  return { text, counts: countOf(data) }
}

/** The data of a backup file, or null when the file is something else or was damaged. */
export function readBackup(text: string): Data | null {
  try {
    const file: unknown = JSON.parse(text)
    if (!isObject(file) || file.app !== APP || file.format !== FORMAT || !isObject(file.data)) return null
    const entries = Object.entries(file.data).filter(([key]) => isKept(key))
    return entries.every(([key, value]) => isValid(key, value)) ? Object.fromEntries(entries) : null
  } catch {
    return null
  }
}

function merged(key: string, saved: unknown, current: unknown) {
  if (key.startsWith(NOTES)) {
    const notes = (current as Note[] | undefined) ?? []
    const ids = new Set(notes.map((note) => note.id))
    return [...notes, ...(saved as Note[]).filter((note) => !ids.has(note.id))].sort((a, b) => a.createdAt - b.createdAt)
  }
  if (key.startsWith(VIEWED)) return { ...(saved as Marks), ...(current as Marks | undefined) }
  return { ...(current as Data | undefined), ...(saved as Data) }
}

/**
 * Adds a backup to what is stored. Notes and viewed marks made since then stay as they are, and nothing is removed.
 * Throws when Chrome could not save it, so a half restored backup is never reported as done.
 */
export async function restoreBackup(data: Data): Promise<Counts> {
  const current = await chrome.storage.local.get(Object.keys(data))
  await chrome.storage.local.set(Object.fromEntries(Object.entries(data).map(([key, saved]) => [key, merged(key, saved, current[key])])))
  return countOf(data)
}
