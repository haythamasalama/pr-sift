// Every label GitHub's main merge button can carry, in the classic and the new merge box: the three methods, the confirm
// step, auto-merge and the merge queue. Anything else (Resolve conflicts, Update branch) is not the merge button.
const LABEL =
  /^(?:confirm )?(?:squash and merge|merge pull request|rebase and merge|merge|enable auto-merge(?: \((?:squash|merge|rebase)\))?|merge when ready|add to merge queue|merge without waiting for requirements to be met.*)$/i

export interface MergeBoxButton {
  button: HTMLButtonElement
  anchor: Element
  disabled: boolean
  /** GitHub's button height, so PR Sift's button lines up with it in the classic and the new merge box. */
  height: number
  fontSize: string
}

// GitHub's merge button shares a group with the caret that picks the method, so PR Sift's button goes after the group.
function groupOf(button: HTMLButtonElement): Element {
  let el: Element = button
  for (let depth = 0; depth < 3 && el.parentElement; depth++) {
    const parent: HTMLElement = el.parentElement
    const buttons = [...parent.querySelectorAll('button')]
    if (buttons.length > 3) break
    if (buttons.some((b) => b !== button && b.hasAttribute('aria-haspopup'))) return parent
    el = parent
  }
  return button
}

const isRow = (el: Element) => {
  const style = getComputedStyle(el)
  return style.display.includes('flex') && !style.flexDirection.startsWith('column')
}

// GitHub keeps the button group in its own block next to the command line hint. Going up to the nearest flex row puts
// PR Sift's button on the same line instead of under GitHub's.
function rowItemOf(group: Element): Element {
  let el = group
  for (let depth = 0; depth < 3 && el.parentElement; depth++) {
    if (isRow(el.parentElement)) return el
    if (el.parentElement.querySelectorAll('button').length > 3) break
    el = el.parentElement
  }
  return group
}

// GitHub can draw more than one merge button at once (the merge box, and the copy behind the new Merge status
// button), so an enabled one wins: PR Sift's button follows the one GitHub lets you press.
export function findMergeButton(root: ParentNode = document): MergeBoxButton | null {
  let first: MergeBoxButton | null = null
  for (const button of root.querySelectorAll('button')) {
    if (!LABEL.test((button.textContent ?? '').replace(/\s+/g, ' ').trim())) continue
    if (button.closest('[role="menu"], [role="listbox"], [role="dialog"], [hidden], [popover]')) continue
    if (!button.getClientRects().length) continue
    const match = {
      button,
      anchor: rowItemOf(groupOf(button)),
      disabled: button.disabled || button.getAttribute('aria-disabled') === 'true',
      height: Math.round(button.getBoundingClientRect().height),
      fontSize: getComputedStyle(button).fontSize,
    }
    if (!match.disabled) return match
    first ??= match
  }
  return first
}
