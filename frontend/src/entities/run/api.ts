import { apiRequest } from '../../shared/api/client'
import type { AnalysisRun } from './model'

export function getRuns(connectionId: number, signal: AbortSignal): Promise<AnalysisRun[]> {
    return apiRequest(`/connections/${connectionId}/runs`, { signal })
}
