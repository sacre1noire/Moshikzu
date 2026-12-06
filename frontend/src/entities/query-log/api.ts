import { fakeRequest } from '../../shared/api/fakeRequest'
import { queryLog } from './mock'
import type { QueryLogEntry } from './model'

export function getQueryLog(connectionId: number): Promise<QueryLogEntry[]> {
    return fakeRequest(() =>
        queryLog
            .filter((entry) => entry.connection_id === connectionId)
            .sort((a, b) => b.id - a.id),
    )
}
