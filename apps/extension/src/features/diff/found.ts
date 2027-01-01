import { inject, type InjectionKey, type Ref } from 'vue'
import type { DiffMatch } from '@pr-sift/core'

/** A match in one of the files of a review. */
export interface FileMatch extends DiffMatch {
  path: string
}

export interface FoundInDiffs {
  /** How many letters each match has. */
  length: Ref<number>
  /** By file, then by line. It stays the same while the walk moves, so only two files are drawn again at each step. */
  matches: Ref<ReadonlyMap<string, ReadonlyMap<string, readonly FileMatch[]>>>
  /** The one that is walked to. */
  now: Ref<FileMatch | null>
}

export const foundKey: InjectionKey<FoundInDiffs> = Symbol('found-in-diffs')
export const useFound = () => inject(foundKey, null)

export const lineKey = ({ side, line }: Pick<DiffMatch, 'side' | 'line'>) => `${side}:${line}`
