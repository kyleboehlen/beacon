import { type BeaconError, type BeaconResponse } from '@/shared/models'
import { useToast } from '@/shared/lib/composables/useToast'

export const useBeaconApi = () => {
  const baseUrl = import.meta.env.VITE_BEACON_API_URL
  const toast = useToast()

  /**
   * Calls the backend. A failed call shows a toast, unless `onError` is passed.
   * @param onError Gets the errors instead of the toast. An empty list means we don't know whether the request worked.
   * @returns The response payload, or `false` if the call failed
   */
  const beaconApiCall = async <T, R>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    body?: T,
    { onError }: { onError?: (errors: BeaconError[]) => void } = {},
  ): Promise<R | false> => {
    let errors: BeaconError[] = []
    let isRejection = false

    try {
      const response = await fetch(baseUrl + endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      })

      const responseJson: BeaconResponse<R> = await response.json()
      if (response.ok && responseJson.success) return responseJson.payload

      errors = responseJson.errors ?? []
      isRejection = response.ok
    } catch {
      // The backend couldn't be reached, or the response wasn't JSON
    }

    if (onError) {
      onError(errors)
    } else if (isRejection) {
      errors.forEach(error => toast.error(error.message))
    } else {
      // Includes a malformed request (400): its messages are meant for developers, not players
      toast.error('An unexpected error occurred. Please try again.')
    }

    return false
  }

  return {
    beaconApiCall,
  }
}
