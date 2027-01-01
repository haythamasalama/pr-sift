import { computed, onScopeDispose, shallowRef } from 'vue'
import { storageGet, storageSet, watchStorage } from '../../lib/extension'
import { currentVersion } from '../../lib/updates'
import { isNewVersion, NEWS_KEYS, newsFor, type NewsState } from './news'

export function useNews() {
  const state = shallowRef<NewsState>({})
  const stops = NEWS_KEYS.map((key) => watchStorage(key, (value) => (state.value = { ...state.value, [key]: value })))
  onScopeDispose(() => stops.forEach((stop) => stop()))

  const version = currentVersion()
  // One key can arrive before the others, and half of them would name something already seen.
  const loaded = computed(() => NEWS_KEYS.every((key) => key in state.value))
  const news = computed(() => (loaded.value ? newsFor(state.value, version) : []))
  /** The dot on What's new. */
  const fresh = computed(() => news.value.length > 0 || (loaded.value && isNewVersion(state.value, version)))
  /** Nothing has said it yet, so its card shows by itself, once. The mark on the button stays until it is read. */
  const unannounced = computed(() => news.value.some((item) => !state.value.newsShown?.includes(item.id)))

  async function remember(key: 'newsSeen' | 'newsShown', ids: string[]) {
    const known = (await storageGet<string[]>(key)) ?? []
    await storageSet({ [key]: [...new Set([...known, ...ids])] })
  }
  async function markSeen() {
    const ids = news.value.map((item) => item.id)
    await storageSet({ newsVersion: version })
    if (ids.length) await remember('newsSeen', ids)
  }
  const markShown = () =>
    remember(
      'newsShown',
      news.value.map((item) => item.id),
    )

  return { version, news, fresh, unannounced, markSeen, markShown }
}
