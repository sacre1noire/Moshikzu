import { apiRequest } from '../../shared/api/client'
import type { SchemaSnapshot, TableDetails, TableVersion } from './model'

export function getTableHistory(
    connectionId: number,
    schema: string,
    name: string,
    signal: AbortSignal,
): Promise<TableVersion[]> {
    const params = new URLSearchParams({ schema_name: schema, name })
    return apiRequest(`/connections/${connectionId}/schema/table/history?${params}`, { signal })
}

export function getSchema(connectionId: number, runId: string | null, signal: AbortSignal): Promise<SchemaSnapshot | null> {
    const query = runId === null ? '' : `?${new URLSearchParams({ run_id: runId })}`
    return apiRequest(`/connections/${connectionId}/schema${query}`, { signal })
}

export function getTable(
    connectionId: number,
    schema: string,
    name: string,
    runId: string | null,
    signal: AbortSignal,
): Promise<TableDetails> {
    const params = new URLSearchParams({ schema_name: schema, name })
    if (runId !== null) params.set('run_id', runId)
    return apiRequest(`/connections/${connectionId}/schema/table?${params}`, { signal })
}
