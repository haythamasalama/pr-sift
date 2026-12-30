import { computed, onScopeDispose, shallowRef } from 'vue'
import { watchStorage } from '../../lib/extension'
import { START_KEY, STEP_IDS, type StartState } from './startState'

export function useStart() {
  const state = shallowRef<StartState | null>(null)
  onScopeDispose(watchStorage<StartState>(START_KEY, (value) => (state.value = value ?? { opens: 0, done: [] })))

  const loaded = computed(() => state.value !== null)
  const opens = computed(() => state.value?.opens ?? 0)
  const done = computed(() => state.value?.done ?? [])
  const learning = computed(() => Boolean(state.value?.fresh && !state.value.hidden && done.value.length < STEP_IDS.length))
  /** Installed, and the button was never pressed. */
  const untouched = computed(() => Boolean(state.value?.fresh && opens.value === 0))

  return { loaded, opens, done, learning, untouched }
}
