import { describe, expect, it, vi } from 'vitest'
import { guardWhenUnavailable, unavailableAttributes } from './unavailable.ts'

describe('unavailable', () => {
  describe('unavailableAttributes', () => {
    it('announces the control as unavailable without natively disabling it', () => {
      expect(unavailableAttributes(true)).toStrictEqual({ 'aria-disabled': 'true' })
    })

    it('adds nothing while available', () => {
      expect(unavailableAttributes(false)).toStrictEqual({})
    })
  })

  describe('guardWhenUnavailable', () => {
    const createClick = () => new MouseEvent('click', { bubbles: true, cancelable: true })

    it('passes the click to the handler while available', () => {
      const handler = vi.fn()
      const click = createClick()

      guardWhenUnavailable(() => false, handler)(click)

      expect(handler).toHaveBeenCalledExactlyOnceWith(click)
      expect(click.defaultPrevented).toBe(false)
    })

    it('cancels the click and skips the handler while unavailable', () => {
      const handler = vi.fn()
      const click = createClick()

      guardWhenUnavailable(() => true, handler)(click)

      expect(handler).not.toHaveBeenCalled()
      expect(click.defaultPrevented).toBe(true)
    })

    it('checks whether the control is unavailable on every click', () => {
      let unavailable = true
      const handler = vi.fn()
      const guardedHandler = guardWhenUnavailable(() => unavailable, handler)

      guardedHandler(createClick())
      expect(handler).not.toHaveBeenCalled()

      unavailable = false
      guardedHandler(createClick())
      expect(handler).toHaveBeenCalledTimes(1)

      unavailable = true
      guardedHandler(createClick())
      expect(handler).toHaveBeenCalledTimes(1)
    })
  })
})
