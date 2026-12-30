import { onScopeDispose, watch, type Ref } from 'vue'
import { FOLDER_CHIP } from '@pr-sift/core'
import { watchStorage } from '../../lib/extension'
import type { Settings } from '../../lib/types'
import { tickSteps, type StepId } from './startState'

const LOOKS = ['theme', 'themeStyle', 'codeTheme'] as const

/** Steps that leave something in storage tick themselves, wherever they were done. */
function stepsIn(settings: Partial<Settings> | undefined): StepId[] {
  if (!settings) return []
  const steps: StepId[] = []
  if (settings.hiddenTypes?.some((key) => key.startsWith(FOLDER_CHIP))) steps.push('folder')
  if (LOOKS.some((key) => key in settings)) steps.push('colors')
  if (settings.assistantAccess) steps.push('ai')
  return steps
}

export function useStepTicks(active: Ref<boolean>) {
  let stops: (() => void)[] = []
  const stopAll = () => {
    stops.forEach((stop) => stop())
    stops = []
  }
  const tick = (steps: StepId[]) => steps.length && void tickSteps(steps)

  watch(
    active,
    (on) => {
      stopAll()
      if (!on) return
      stops = [
        watchStorage<Partial<Settings>>('settings', (settings) => tick(stepsIn(settings))),
        watchStorage<string>('token', (token) => tick(token ? ['github'] : [])),
      ]
    },
    { immediate: true },
  )
  onScopeDispose(stopAll)
}
