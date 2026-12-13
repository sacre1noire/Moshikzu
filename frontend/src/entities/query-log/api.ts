import { apiRequest } from '../../shared/api/client'
import type { QueryLogEntry } from './model'

export function getQueryLog(connectionId: number, signal: AbortSignal): Promise<QueryLogEntry[]> {
    return apiRequest(`/connections/${connectionId}/query-logs`, { signal })
}
