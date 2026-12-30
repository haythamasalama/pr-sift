import { computed, onScopeDispose, shallowRef } from 'vue'
import { watchStorage } from '../../lib/extension'
import { START_KEY, STEP_IDS, type StartState } from './startState'

// Whoever put the first steps away and went on without them knows PR Sift by then, so their button leaves the top bar too.
const OPENS_TO_KEEP = 5

export function useStart() {
  const state = shallowRef<StartState | null>(null)
  onScopeDispose(watchStorage<StartState>(START_KEY, (value) => (state.value = value ?? { opens: 0 })))

  const loaded = computed(() => state.value !== null)
  const opens = computed(() => state.value?.opens ?? 0)
  /** Installed, and PR Sift was never opened. */
  const untouched = computed(() => Boolean(state.value?.fresh && opens.value === 0))
  /** Still needs to be told where to press. */
  const guided = computed(() => untouched.value && !state.value?.hidden)

  const done = computed(() => state.value?.done ?? [])
  const away = computed(() => state.value?.away === true)
  /** Has first steps left in the review. */
  const learning = computed(
    () => Boolean(state.value?.fresh) && done.value.length < STEP_IDS.length && (!away.value || opens.value <= OPENS_TO_KEEP),
  )

  return { loaded, opens, untouched, guided, done, away, learning }
}
