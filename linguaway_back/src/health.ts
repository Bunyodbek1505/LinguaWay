import type { HealthResponse } from '@linguaway/shared'

export function health(): HealthResponse {
  return { status: 'ok', service: 'linguaway-back' }
}
