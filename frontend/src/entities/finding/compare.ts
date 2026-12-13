import type { Finding } from './model'

export interface FindingsComparison {
    fixed: Finding[]
    added: Finding[]
    unchanged: Finding[]
}

function findingKey(finding: Finding): string {
    if (!finding.rule_code) return JSON.stringify([finding.table_name, finding.title])
    return JSON.stringify([finding.rule_code, finding.schema_name, finding.table_name, finding.affected_columns])
}

export function compareFindings(before: Finding[], after: Finding[]): FindingsComparison {
    // У ручных находок могут совпадать таблица и заголовок. Сопоставляем их по одной.
    const remaining = new Map<string, Finding[]>()
    for (const finding of before) {
        const key = findingKey(finding)
        const group = remaining.get(key)
        if (group) group.push(finding)
        else remaining.set(key, [finding])
    }

    const added: Finding[] = []
    const unchanged: Finding[] = []
    for (const finding of after) {
        const match = remaining.get(findingKey(finding))?.pop()
        if (match) unchanged.push(finding)
        else added.push(finding)
    }
    return { fixed: Array.from(remaining.values()).flat(), added, unchanged }
}
