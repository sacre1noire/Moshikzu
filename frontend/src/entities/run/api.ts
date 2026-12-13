import { apiRequest } from '../../shared/api/client'
import type { AnalysisRun } from './model'

export function getRuns(connectionId: number, signal: AbortSignal): Promise<AnalysisRun[]> {
    return apiRequest(`/connections/${connectionId}/runs`, { signal })
}

export function startAnalysis(connectionId: number, signal: AbortSignal): Promise<AnalysisRun> {
    return apiRequest(`/connections/${connectionId}/runs?automatic=true`, { method: 'POST', signal })
}

export function getRun(runId: number, signal: AbortSignal): Promise<AnalysisRun> {
    return apiRequest(`/runs/${runId}`, { signal })
}
