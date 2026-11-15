// Типы совпадают со схемами backend (app/schemas/query_log_entry.py)

// Запись журнала запросов (QueryLogEntryRead)
export interface QueryLogEntry {
    id: number
    connection_id: number
    query: string
    is_anomaly: boolean
    executed_at: string
}
