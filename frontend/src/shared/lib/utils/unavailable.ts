import type { ButtonHTMLAttributes } from 'vue'

/**
 * Gives the attributes that mark a control as unavailable, so every shared button does it the same way. Never native
 * `disabled`, which would take the control out of Tab order (`.agents/commands/accessibility.md`, ARIA Attributes).
 * @param unavailable - Whether the player can't use the control right now
 * @returns The attributes to bind on the control's element with `v-bind`
 */
export function unavailableAttributes(
  unavailable: boolean,
): Pick<ButtonHTMLAttributes, 'aria-disabled'> {
  return unavailable ? { 'aria-disabled': 'true' } : {}
}

/**
 * Wraps a click handler so a click does nothing while the control is unavailable. Enter and Space need no guard of
 * their own on a `<button>`, because the browser turns them into a click.
 * @param unavailable - Read on every click, so the guard follows the control's current state
 * @param handler - Called with the click while the control is available
 * @returns The click handler to put on the control's element
 */
export function guardWhenUnavailable(
  unavailable: () => boolean,
  handler: (event: MouseEvent) => void,
): (event: MouseEvent) => void {
  return (event) => {
    if (unavailable()) {
      // Otherwise a submit button would still submit its form
      event.preventDefault()
      return
    }

    handler(event)
  }
}
