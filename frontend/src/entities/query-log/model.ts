export interface QueryLogEntry {
    id: number
    connection_id: number
    query: string
    is_anomaly: boolean
    executed_at: string
}
