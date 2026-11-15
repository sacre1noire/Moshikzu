import type { AnalysisRun } from './model'

// Демо-данные вместо таблицы analysis_runs. В лабе 5 файл удалим.
export const runs: AnalysisRun[] = [
    {
        id: 1,
        connection_id: 1,
        status: 'done',
        tables_count: 4,
        started_at: '2026-11-08T10:00:00Z',
        finished_at: '2026-11-08T10:02:30Z',
    },
    {
        id: 2,
        connection_id: 1,
        status: 'failed',
        tables_count: null,
        started_at: '2026-11-11T09:15:00Z',
        finished_at: '2026-11-11T09:15:20Z',
    },
    {
        id: 3,
        connection_id: 1,
        status: 'done',
        tables_count: 4,
        started_at: '2026-11-14T15:30:00Z',
        finished_at: '2026-11-14T15:32:10Z',
    },
    {
        id: 4,
        connection_id: 2,
        status: 'done',
        tables_count: 3,
        started_at: '2026-11-12T18:00:00Z',
        finished_at: '2026-11-12T18:01:05Z',
    },
    {
        id: 5,
        connection_id: 2,
        status: 'running',
        tables_count: null,
        started_at: '2026-11-15T08:00:00Z',
        finished_at: null,
    },
]
