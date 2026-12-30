import { inject, type InjectionKey, type Ref } from 'vue'
import type { Thread } from '../review/conversation'
import type { PrFile } from '../../lib/types'

export interface FileContext {
  canExpand: Ref<boolean>
  loadLines: (filename: string) => Promise<string[]>
  loadImage?: (file: PrFile, side: 'before' | 'after') => Promise<BlobPart[]>
  githubUrl: (filename: string) => Promise<string>
  /** The whole file in PR Sift's Code tab, where there is one. */
  inCode?: { href: (filename: string) => string | undefined; open: (filename: string) => void }
  comments?: Ref<ReadonlyMap<string, number>>
  threads?: Ref<ReadonlyMap<string, Thread[]>>
}

export const fileContextKey: InjectionKey<FileContext> = Symbol('file-context')

export const useFileContext = () => inject(fileContextKey, null)
