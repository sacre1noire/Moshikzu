import { apiRequest } from '../../shared/api/client'
import type { Finding } from './model'

export function getFindings(runId: number, signal: AbortSignal): Promise<Finding[]> {
    return apiRequest(`/runs/${runId}/findings`, { signal })
}
