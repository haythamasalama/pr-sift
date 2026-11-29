import { computed, inject, type ComputedRef, type InjectionKey } from 'vue'
import type { PrFile } from '../../lib/types'

/**
 * How a file stands after the latest push you refreshed to: changed since you viewed it ('updated'),
 * changed by the push but not viewed yet ('changed'), or added by the push ('new').
 */
export type Freshness = 'updated' | 'changed' | 'new' | null

export const freshnessKey: InjectionKey<ComputedRef<(f: PrFile) => Freshness>> = Symbol('freshness')

export function useFreshness(file: () => PrFile) {
  const of = inject(freshnessKey, null)
  return computed<Freshness>(() => of?.value(file()) ?? null)
}
