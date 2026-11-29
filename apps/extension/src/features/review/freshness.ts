import { computed, inject, type ComputedRef, type InjectionKey } from 'vue'
import type { PrFile } from '../../lib/types'

/** How a file stands after a new push: changed since you viewed it, or new in the pull request. */
export type Freshness = 'updated' | 'new' | null

export const freshnessKey: InjectionKey<ComputedRef<(f: PrFile) => Freshness>> = Symbol('freshness')

export function useFreshness(file: () => PrFile) {
  const of = inject(freshnessKey, null)
  return computed<Freshness>(() => of?.value(file()) ?? null)
}
