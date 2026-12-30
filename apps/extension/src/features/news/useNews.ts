import { computed, onScopeDispose, shallowRef } from 'vue'
import { storageGet, storageSet, watchStorage } from '../../lib/extension'
import { currentVersion } from '../../lib/updates'
import { NEWS_KEYS, newsFor, type NewsState } from './news'

export function useNews() {
  const state = shallowRef<NewsState>({})
  const stops = NEWS_KEYS.map((key) => watchStorage(key, (value) => (state.value = { ...state.value, [key]: value })))
  onScopeDispose(() => stops.forEach((stop) => stop()))

  const version = currentVersion()
  const news = computed(() => newsFor(state.value, version))

  async function markSeen(ids: string[]) {
    const seen = (await storageGet<string[]>('newsSeen')) ?? []
    await storageSet({ newsSeen: [...new Set([...seen, ...ids])] })
  }

  return { news, markSeen }
}
