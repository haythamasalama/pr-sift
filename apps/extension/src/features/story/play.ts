/** One thing the pointer does: it goes to a place on a screen and presses it, and the next screen is there. */
export interface Act {
  scene: string
  /** What the browser's address says there. */
  address?: string
  spot?: string
  /** It holds what the last press took, and lets it go there. */
  carry?: true
  /** Words that are written on the way: after the press when they go into the place itself, before it when they don't. */
  type?: { into: string; text: string }
}

export interface Moment {
  /** The act that is on, and the one whose screen is shown: the next one as soon as the press is over. */
  act: number
  shown: number
  /** How much of the way from the last press to this one is done, 0 to 1. */
  way: number
  /** The press itself, 0 to 1 and gone. */
  press: number
  typed: string
}

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
const part = (p: number, from: number, to: number) => clamp((p - from) / (to - from))
export const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2)

/** The screen turns to the next one here. What is left of the act is for reading. */
export const TURN = 0.7

/** What there is to see at a time counted in acts. The same time always gives the same picture, forward and back. */
export function momentAt(acts: readonly Act[], time: number): Moment {
  const act = clamp(Math.floor(time), 0, acts.length - 1)
  const p = clamp(time - act)
  const { spot, type } = acts[act]!
  const into = !!type && type.into === spot
  const [go, there] = into ? [0.04, 0.28] : type ? [0.42, 0.58] : [0.06, 0.52]
  const [down, up] = into ? [0.3, 0.42] : [0.6, TURN + 0.04]
  const [first, final] = into ? [0.38, 0.66] : [0.04, 0.38]
  const hit = part(p, down, up)
  return {
    act,
    shown: p >= TURN && act < acts.length - 1 ? act + 1 : act,
    way: spot ? ease(part(p, go, there)) : 0,
    press: spot && hit < 1 ? hit : 0,
    typed: type ? type.text.slice(0, Math.round(part(p, first, final) * type.text.length)) : '',
  }
}
