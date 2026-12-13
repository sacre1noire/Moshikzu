export interface QueryLogEntry {
    id: number
    connection_id: number
    query: string
    is_anomaly: boolean
    executed_at: string
}

export interface MonitorStatus {
    enabled: boolean
    ml_enabled: boolean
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
    ml_status: 'disabled' | 'pending' | 'running' | 'done' | 'failed'
    ml_error: string | null
}

export interface QuerySample {
    id: number
    statement_key: string
    template_hash: string
    query: string
    calls: number
    total_exec_ms: number
    mean_exec_ms: number
    statistical_analysis: StatisticalAnalysis | null
    ml_analysis: MLAnalysis | null
}

export interface MetricAssessment {
    value: number
    median: number
    mad: number
    threshold: number
    score: number
}

interface Assessment {
    version: string
    status: 'cold_start' | 'scored'
    score: number | null
    is_anomaly: boolean | null
}

export interface StatisticalAnalysis extends Assessment {
    history_size: number
    required_history: number
    calls_per_minute: MetricAssessment | null
    mean_exec_ms: MetricAssessment | null
    reasons: ('frequency_spike' | 'latency_spike')[]
}

export interface MLAnalysis extends Assessment {
    model: string
    model_digest: string
    reference_size: number
    required_references: number
    threshold: number
    nearest_template_hash: string | null
    similarity: number | null
    reason: 'novel_sql_template' | null
}
