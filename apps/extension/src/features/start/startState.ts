import { storageGet, storageSet } from '../../lib/extension'

export const STEP_IDS = ['open', 'filter', 'folder', 'github', 'colors', 'note', 'ai'] as const
export type StepId = (typeof STEP_IDS)[number]

export interface StartState {
  /** Set when PR Sift is installed, so whoever already used it is not taught again. */
  fresh?: boolean
  /** How many times the PR Sift button was pressed. */
  opens: number
  done: StepId[]
  hidden?: boolean
}

export const START_KEY = 'start'
export const FRESH_START: StartState = { fresh: true, opens: 0, done: [] }
const NOT_FRESH: StartState = { opens: 0, done: [] }

let writing = Promise.resolve()

function change(update: (state: StartState) => StartState): Promise<void> {
  writing = writing.then(async () => {
    const state = (await storageGet<StartState>(START_KEY)) ?? NOT_FRESH
    const next = update(state)
    if (next !== state) await storageSet({ [START_KEY]: next })
  })
  return writing
}

export function tickSteps(ids: readonly StepId[]) {
  return change((state) => {
    const added = ids.filter((id) => !state.done.includes(id))
    return added.length ? { ...state, done: [...state.done, ...added] } : state
  })
}

export const countOpen = () => change((state) => ({ ...state, opens: state.opens + 1 }))
export const hideStart = () => change((state) => ({ ...state, hidden: true }))
export const restartStart = () => change(() => FRESH_START)
