import { storageGet, storageSet } from '../../lib/extension'

export const STEP_IDS = ['type', 'folder', 'note', 'ai', 'look'] as const
export type StepId = (typeof STEP_IDS)[number]

export interface StartState {
  /** Set when PR Sift is installed, so whoever already used it is not shown the way again. */
  fresh?: boolean
  /** How many times PR Sift was opened. */
  opens: number
  /** The card beside the button was closed. */
  hidden?: boolean
  /** What was tried from the first steps in the review. */
  done?: StepId[]
  /** The first steps were put away. They wait in the review's top bar. */
  away?: boolean
}

export const START_KEY = 'start'
export const FRESH_START: StartState = { fresh: true, opens: 0 }
const NOT_FRESH: StartState = { opens: 0 }

let writing = Promise.resolve()

function change(update: (state: StartState) => StartState): Promise<void> {
  writing = writing.then(async () => {
    const state = (await storageGet<StartState>(START_KEY)) ?? NOT_FRESH
    const next = update(state)
    if (next !== state) await storageSet({ [START_KEY]: next })
  })
  return writing
}

export const countOpen = () => change((state) => ({ ...state, opens: state.opens + 1 }))
export const hideStart = () => change((state) => ({ ...state, hidden: true }))
export const putAway = (away: boolean) => change((state) => ({ ...state, away }))

export function tickSteps(ids: readonly StepId[]) {
  return change((state) => {
    const done = state.done ?? []
    const added = ids.filter((id) => !done.includes(id))
    return added.length ? { ...state, done: [...done, ...added] } : state
  })
}
