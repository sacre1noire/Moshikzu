// Типы совпадают со схемами backend (app/schemas/analysis_run.py)

export type RunStatus = 'pending' | 'running' | 'done' | 'failed'

// Запуск анализа (AnalysisRunRead)
export interface AnalysisRun {
    id: number
    connection_id: number
    status: RunStatus
    tables_count: number | null // заполняется только у завершённого (done) запуска
    started_at: string
    finished_at: string | null // null, пока запуск не завершён
}

// Record<RunStatus, string> — объект, где для КАЖДОГО статуса обязана быть строка.
// Если на backend появится новый статус и мы добавим его в RunStatus,
// TypeScript подсветит места, где для него не хватает подписи.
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

// Последний успешно завершённый запуск. Список уже отсортирован «новые сверху»,
// поэтому первый найденный done — самый свежий. Если таких нет — undefined.
export function getLatestDoneRun(runs: AnalysisRun[]): AnalysisRun | undefined {
    return runs.find((run) => run.status === 'done')
}
