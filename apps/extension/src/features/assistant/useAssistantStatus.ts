import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { LINK_COUNT, LINK_KEY } from '../../lib/assistantLink'
import { onStorageKey, storageGet } from '../../lib/extension'

/** What is known about the assistants on this computer, kept up to date by the worker that talks to them. */
export function useAssistantStatus() {
  /** How many are connected now. */
  const links = shallowRef(0)
  /** One connected here before, so the setup is done even while none is running. */
  const known = shallowRef(false)
  const loaded = shallowRef(false)
  const stops: (() => void)[] = []

  onMounted(async () => {
    stops.push(
      onStorageKey<number>(LINK_COUNT, (n) => (links.value = n ?? 0)),
      onStorageKey<string>(LINK_KEY, (key) => (known.value = Boolean(key))),
    )
    links.value = (await storageGet<number>(LINK_COUNT)) ?? 0
    known.value = Boolean(await storageGet<string>(LINK_KEY))
    loaded.value = true
  })
  onBeforeUnmount(() => stops.forEach((stop) => stop()))

  return { links, known, loaded }
}
