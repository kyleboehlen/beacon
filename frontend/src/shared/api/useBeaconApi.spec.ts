import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ErrorCode } from '@/shared/models/generated/error-code'
import { useToast } from '@/shared/lib/composables/useToast'
import { useBeaconApi } from './useBeaconApi'

const genericError = 'An unexpected error occurred. Please try again.'

const toastMessages = () => useToast().toasts.map((toast) => toast.message)

describe('useBeaconApi', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('returns the payload on success, without a toast', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ success: true, payload: { name: 'Beacon' }, errors: null }),
    )

    const result = await useBeaconApi().beaconApiCall('GET', '/Test')

    expect(result).toEqual({ name: 'Beacon' })
    expect(toastMessages()).toEqual([])
  })

  it('shows a toast for each error and returns false when the backend says no', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({
        success: false,
        payload: null,
        errors: [
          { code: ErrorCode.RuleNotSupported, message: 'First problem' },
          { code: ErrorCode.RuleRelationshipViolated, message: 'Second problem' },
        ],
      }),
    )

    const result = await useBeaconApi().beaconApiCall('GET', '/Test')

    expect(result).toBe(false)
    expect(toastMessages()).toEqual(['First problem', 'Second problem'])
  })

  it('shows the generic toast and returns false for a 400', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json(
        {
          success: false,
          payload: null,
          errors: [{ code: ErrorCode.InvalidRequest, message: 'Not shown' }],
        },
        { status: 400 },
      ),
    )

    const result = await useBeaconApi().beaconApiCall('GET', '/Test')

    expect(result).toBe(false)
    expect(toastMessages()).toEqual([genericError])
  })

  it('shows the generic toast and returns false for a 500', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response('', { status: 500 }))

    const result = await useBeaconApi().beaconApiCall('GET', '/Test')

    expect(result).toBe(false)
    expect(toastMessages()).toEqual([genericError])
  })

  it('shows the generic toast and returns false when the backend cannot be reached', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const result = await useBeaconApi().beaconApiCall('GET', '/Test')

    expect(result).toBe(false)
    expect(toastMessages()).toEqual([genericError])
  })

  it('shows the generic toast and returns false when a 200 is not JSON', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response('<html></html>'))

    const result = await useBeaconApi().beaconApiCall('GET', '/Test')

    expect(result).toBe(false)
    expect(toastMessages()).toEqual([genericError])
  })
})
