// Типы совпадают со схемами backend (app/schemas/finding.py)

export type Severity = 'low' | 'medium' | 'high'

// Находка — проблема, найденная при анализе (FindingRead)
export interface Finding {
    id: number
    run_id: number
    table_name: string
    severity: Severity
    title: string
    description: string
}

export const SEVERITY_LABELS: Record<Severity, string> = {
    high: 'Высокая',
    medium: 'Средняя',
    low: 'Низкая',
}

export const SEVERITY_COLORS: Record<Severity, string> = {
    high: 'red',
    medium: 'yellow',
    low: 'green',
}

// Порядок важности для сортировки: чем меньше число, тем выше в списке
const SEVERITY_ORDER: Record<Severity, number> = {
    high: 0,
    medium: 1,
    low: 2,
}

// Сначала высокая важность, потом средняя, потом низкая.
// [...findings] — копия: sort меняет массив на месте, а исходный трогать не нужно
export function sortBySeverity(findings: Finding[]): Finding[] {
    return [...findings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}
