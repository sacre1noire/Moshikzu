import { apiRequest } from '../../shared/api/client'
import type { MonitorStatus, QueryLogEntry, QuerySample, QueryWindow } from './model'

export function getQueryLog(connectionId: number, signal: AbortSignal): Promise<QueryLogEntry[]> {
    return apiRequest(`/connections/${connectionId}/query-logs`, { signal })
}

export async function getMonitoring(connectionId: number, signal: AbortSignal) {
    const path = `/connections/${connectionId}/query-stats`
    const [status, windows] = await Promise.all([
        apiRequest<MonitorStatus>(path, { signal }),
        apiRequest<QueryWindow[]>(`${path}/windows`, { signal }),
    ])
    return { status, windows }
}

export function setMonitoring(connectionId: number, enabled: boolean, signal: AbortSignal): Promise<void> {
    return apiRequest(`/connections/${connectionId}/query-stats`, { method: enabled ? 'POST' : 'DELETE', signal })
}

export function getSamples(connectionId: number, windowId: number, signal: AbortSignal): Promise<QuerySample[]> {
    return apiRequest(`/connections/${connectionId}/query-stats/windows/${windowId}`, { signal })
}
