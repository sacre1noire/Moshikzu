import { fakeRequest } from '../../shared/api/fakeRequest'
import { runs } from './mock'
import type { AnalysisRun } from './model'

// GET /connections/{connection_id}/runs — новые сверху, как в backend
export function getRuns(connectionId: number): Promise<AnalysisRun[]> {
    return fakeRequest(() =>
        runs
            .filter((run) => run.connection_id === connectionId)
            .sort((a, b) => b.id - a.id),
    )
}
