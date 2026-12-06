import type { Finding } from './model'

export interface FindingsComparison {
    fixed: Finding[]
    added: Finding[]
    unchanged: Finding[]
}

function findingKey(finding: Finding): string {
    return `${finding.table_name}::${finding.title}`
}

export function compareFindings(before: Finding[], after: Finding[]): FindingsComparison {
    const beforeKeys = new Set(before.map(findingKey))
    const afterKeys = new Set(after.map(findingKey))

    return {
        fixed: before.filter((finding) => !afterKeys.has(findingKey(finding))),
        added: after.filter((finding) => !beforeKeys.has(findingKey(finding))),
        unchanged: after.filter((finding) => beforeKeys.has(findingKey(finding))),
    }
}
