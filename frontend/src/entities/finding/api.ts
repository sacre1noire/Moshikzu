import { fakeRequest } from '../../shared/api/fakeRequest'
import { findings } from './mock'
import type { Finding } from './model'

export function getFindings(runId: number): Promise<Finding[]> {
    return fakeRequest(() =>
        findings
            .filter((finding) => finding.run_id === runId)
            .sort((a, b) => b.id - a.id),
    )
}
