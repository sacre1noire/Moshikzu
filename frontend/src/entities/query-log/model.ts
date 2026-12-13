export interface QueryLogEntry {
    id: number
    connection_id: number
    query: string
    is_anomaly: boolean
    executed_at: string
}

export interface MonitorStatus {
    enabled: boolean
    stream_id: string | null
    sampled_at: string | null
    error_message: string | null
}

export interface QueryWindow {
    id: number
    stream_id: string
    started_at: string
    ended_at: string
    normalizer_version: string
    skipped: number
}

export interface QuerySample {
    id: number
    statement_key: string
    template_hash: string
    query: string
    calls: number
    total_exec_ms: number
    mean_exec_ms: number
}
