import type { Finding } from './model'

export interface FindingsComparison {
    fixed: Finding[] // были в первом запуске, во втором пропали — исправлены
    added: Finding[] // появились во втором запуске
    unchanged: Finding[] // есть в обоих
}

// У находок из разных запусков разные id, поэтому «та же самая проблема» —
// это та же таблица + тот же заголовок
function findingKey(finding: Finding): string {
    return `${finding.table_name}::${finding.title}`
}

// Сравнивает находки двух запусков: before — «было», after — «стало»
export function compareFindings(before: Finding[], after: Finding[]): FindingsComparison {
    // Set — набор уникальных значений с быстрой проверкой has()
    const beforeKeys = new Set(before.map(findingKey))
    const afterKeys = new Set(after.map(findingKey))

    return {
        fixed: before.filter((finding) => !afterKeys.has(findingKey(finding))),
        added: after.filter((finding) => !beforeKeys.has(findingKey(finding))),
        unchanged: after.filter((finding) => beforeKeys.has(findingKey(finding))),
    }
}
