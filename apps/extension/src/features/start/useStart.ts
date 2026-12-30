import { computed, onScopeDispose, shallowRef } from 'vue'
import { watchStorage } from '../../lib/extension'
import { START_KEY, type StartState } from './startState'

export function useStart() {
  const state = shallowRef<StartState | null>(null)
  onScopeDispose(watchStorage<StartState>(START_KEY, (value) => (state.value = value ?? { opens: 0 })))

  const loaded = computed(() => state.value !== null)
  const opens = computed(() => state.value?.opens ?? 0)
  /** Installed, and the button was never pressed. */
  const untouched = computed(() => Boolean(state.value?.fresh && opens.value === 0))
  /** Still needs to be told where to press. */
  const guided = computed(() => untouched.value && !state.value?.hidden)

  return { loaded, opens, untouched, guided }
}
