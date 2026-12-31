import type { FileIcons } from '../../lib/types'
import drawings from './drawings.json'
import type { Drawing } from './icons'
import { fileKind, folderKind } from './names'

export function drawingOf(path: string, folder: boolean, set: Exclude<FileIcons, 'plain'>): Drawing {
  const drawing = folder ? drawings.folders[folderKind(path)] : drawings.files[fileKind(path)]
  return { body: drawing[set], size: set === 'material' ? drawing.size : 16 }
}
