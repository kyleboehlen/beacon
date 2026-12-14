import { useBeaconApi } from '@/shared/api/useBeaconApi'
import { type GetHealthCheckResponse } from '@/shared/models/generated/get-health-check-response.ts'

export const useHealthCheckApi = () => {
  const { beaconApiCall } = useBeaconApi()

  const getHealthCheck = async (): Promise<GetHealthCheckResponse> => {
    const response = await beaconApiCall<null, GetHealthCheckResponse>('GET', '/HealthCheck/HealthCheck')

    if (response === false) {
      return {
        environment: 'unknown',
        database: false,
        emailService: false,
      } as GetHealthCheckResponse
    }

    return response as GetHealthCheckResponse
  }

  return {
    getHealthCheck,
  }
}
