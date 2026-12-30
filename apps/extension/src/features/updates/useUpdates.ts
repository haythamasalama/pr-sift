import { computed, onScopeDispose, shallowRef } from 'vue'
import { applyUpdate, checkForUpdate, currentVersion, openExtensionsPage, watchUpdateReady, type UpdateCheck } from '../../lib/updates'

export function checkMessage(check: UpdateCheck): string {
  switch (check.status) {
    case 'no_update':
      return 'You have the latest version'
    case 'update_available':
      return check.version ? `Downloading ${check.version}…` : 'Downloading the update…'
    case 'throttled':
      return 'Chrome limits this check. It updates PR Sift on its own within a few hours.'
    default:
      return 'Could not check for updates'
  }
}

export function useUpdates() {
  const version = currentVersion()
  const ready = shallowRef('')
  const checking = shallowRef(false)
  const lastCheck = shallowRef<UpdateCheck | null>(null)

  onScopeDispose(watchUpdateReady((value) => (ready.value = value ?? '')))

  /** Chrome refused the last check: the wait grows after each check that found nothing, up to hours. */
  const throttled = computed(() => !ready.value && lastCheck.value?.status === 'throttled')

  const status = computed(() => {
    if (ready.value) return 'Update ready'
    if (checking.value) return 'Checking…'
    return lastCheck.value ? checkMessage(lastCheck.value) : ''
  })

  async function check() {
    if (checking.value) return
    checking.value = true
    try {
      lastCheck.value = await checkForUpdate()
    } finally {
      checking.value = false
    }
  }

  return { version, ready, checking, status, throttled, check, restart: applyUpdate, openExtensionsPage }
}
