import { storageGet, storageSet } from '../../lib/extension'

export interface StartState {
  /** Set when PR Sift is installed, so whoever already used it is not shown the way again. */
  fresh?: boolean
  /** How many times the PR Sift button was pressed. */
  opens: number
  /** The card beside the button was closed. */
  hidden?: boolean
}

export const START_KEY = 'start'
export const FRESH_START: StartState = { fresh: true, opens: 0 }
const NOT_FRESH: StartState = { opens: 0 }

let writing = Promise.resolve()

function change(update: (state: StartState) => StartState): Promise<void> {
  writing = writing.then(async () => {
    const state = (await storageGet<StartState>(START_KEY)) ?? NOT_FRESH
    await storageSet({ [START_KEY]: update(state) })
  })
  return writing
}

export const countOpen = () => change((state) => ({ ...state, opens: state.opens + 1 }))
export const hideStart = () => change((state) => ({ ...state, hidden: true }))
