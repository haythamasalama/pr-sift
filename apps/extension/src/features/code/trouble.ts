import type { Problem } from '../review/problem'

export interface Trouble {
  text: string
  /** The name of the button that opens the settings. */
  fix?: string
  retry?: boolean
}

/** Why GitHub's code search gave nothing, in a line for a narrow list. `connect` says what a token would bring. */
export function searchTrouble(problem: Problem | null, connect: string): Trouble {
  switch (problem?.kind) {
    case 'connect':
      return { text: connect, fix: 'Connect GitHub' }
    case 'token':
      return { text: 'Your GitHub token stopped working.', fix: 'Update token' }
    case 'limit':
      return { text: 'GitHub allows 10 code searches a minute. This one runs by itself in a moment.' }
    case 'offline':
    case 'network':
    case 'timeout':
      return { text: 'Could not reach GitHub.', retry: true }
    default:
      return { text: problem?.status === 422 ? 'GitHub can’t search this repository.' : (problem?.detail ?? ''), retry: true }
  }
}
