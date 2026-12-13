export type RunStatus = 'pending' | 'running' | 'done' | 'failed'

export interface AnalysisRun {
    id: number
    connection_id: number
    status: RunStatus
    automatic: boolean
    claimed_at: string | null
    error_message: string | null
    tables_count: number | null
    started_at: string
    finished_at: string | null
}

export const RUN_STATUS_LABELS: Record<RunStatus, string> = {
    pending: 'В очереди',
    running: 'Выполняется',
    done: 'Завершён',
    failed: 'Ошибка',
}

export const RUN_STATUS_COLORS: Record<RunStatus, string> = {
    pending: 'gray',
    running: 'blue',
    done: 'green',
    failed: 'red',
}

export function getLatestDoneRun(runs: AnalysisRun[]): AnalysisRun | undefined {
    return runs.find((run) => run.status === 'done')
}
