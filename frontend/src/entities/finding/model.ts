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
