import { findingTableName, type Finding, type Severity } from '../../entities/finding/model'

export type SeverityFilter = Severity | 'all'

export interface FindingsFilterValue {
    severity: SeverityFilter
    search: string
}

export const EMPTY_FILTER: FindingsFilterValue = {
    severity: 'all',
    search: '',
}

export function filterFindings(findings: Finding[], filter: FindingsFilterValue): Finding[] {
    const search = filter.search.trim().toLowerCase()

    return findings.filter((finding) => {
        const severityMatches = filter.severity === 'all' || finding.severity === filter.severity
        const searchMatches =
            search === '' ||
            findingTableName(finding).toLowerCase().includes(search) ||
            finding.affected_columns?.some((column) => column.toLowerCase().includes(search)) ||
            finding.title.toLowerCase().includes(search)

        return severityMatches && searchMatches
    })
}
