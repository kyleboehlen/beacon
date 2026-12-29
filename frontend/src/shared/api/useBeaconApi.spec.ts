import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ErrorCode } from '@/shared/models'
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

  describe('with onError', () => {
    it('passes on every error when the backend says no', async () => {
      const errors = [
        { code: ErrorCode.RuleNotSupported, message: 'First problem' },
        { code: ErrorCode.RuleRelationshipViolated, message: 'Second problem' },
      ]
      vi.mocked(fetch).mockResolvedValueOnce(
        Response.json({ success: false, payload: null, errors }),
      )
      const onError = vi.fn()

      const result = await useBeaconApi().beaconApiCall('GET', '/Test', undefined, { onError })

      expect(result).toBe(false)
      expect(onError).toHaveBeenCalledExactlyOnceWith(errors)
      expect(toastMessages()).toEqual([])
    })

    it('passes on the errors of a 400', async () => {
      const errors = [{ code: ErrorCode.InvalidRequest, message: 'The request field is required.' }]
      vi.mocked(fetch).mockResolvedValueOnce(
        Response.json({ success: false, payload: null, errors }, { status: 400 }),
      )
      const onError = vi.fn()

      const result = await useBeaconApi().beaconApiCall('GET', '/Test', undefined, { onError })

      expect(result).toBe(false)
      expect(onError).toHaveBeenCalledExactlyOnceWith(errors)
      expect(toastMessages()).toEqual([])
    })

    it.each([
      ['a 500 is not JSON', new Response('Internal Server Error', { status: 500 })],
      [
        'a 415 is not a BeaconResponse',
        Response.json({ title: 'Unsupported Media Type', status: 415 }, { status: 415 }),
      ],
    ])('passes on an empty list when %s', async (_reason, response) => {
      vi.mocked(fetch).mockResolvedValueOnce(response)
      const onError = vi.fn()

      const result = await useBeaconApi().beaconApiCall('GET', '/Test', undefined, { onError })

      expect(result).toBe(false)
      expect(onError).toHaveBeenCalledExactlyOnceWith([])
      expect(toastMessages()).toEqual([])
    })

    it('passes on an empty list when the backend cannot be reached', async () => {
      vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
      const onError = vi.fn()

      const result = await useBeaconApi().beaconApiCall('GET', '/Test', undefined, { onError })

      expect(result).toBe(false)
      expect(onError).toHaveBeenCalledExactlyOnceWith([])
      expect(toastMessages()).toEqual([])
    })

    it('is not called on success', async () => {
      vi.mocked(fetch).mockResolvedValueOnce(
        Response.json({ success: true, payload: { name: 'Beacon' }, errors: null }),
      )
      const onError = vi.fn()

      const result = await useBeaconApi().beaconApiCall('GET', '/Test', undefined, { onError })

      expect(result).toEqual({ name: 'Beacon' })
      expect(onError).not.toHaveBeenCalled()
      expect(toastMessages()).toEqual([])
    })
  })
})
