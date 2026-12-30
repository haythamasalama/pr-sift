import { watch } from 'vue'
import { tickSteps, type StepId } from './startState'
import { useStart } from './useStart'

/** Ticks the first steps that only the open review can see being done. */
export function useReviewSteps(steps: Partial<Record<StepId, () => boolean>>) {
  const { learning } = useStart()
  watch(
    () => (learning.value ? (Object.keys(steps) as StepId[]).filter((id) => steps[id]!()) : []),
    (ids) => ids.length && void tickSteps(ids),
    { immediate: true },
  )
}
