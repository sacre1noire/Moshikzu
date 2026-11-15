import { Badge } from '@mantine/core'
import { SEVERITY_COLORS, SEVERITY_LABELS, type Severity } from './model'

interface SeverityBadgeProps {
    severity: Severity
}

function SeverityBadge({ severity }: SeverityBadgeProps) {
    return (
        // flexShrink: 0 — в узкой строке бейдж не сжимается и текст не обрезается
        <Badge color={SEVERITY_COLORS[severity]} variant="light" style={{ flexShrink: 0 }}>
            {SEVERITY_LABELS[severity]}
        </Badge>
    )
}

export default SeverityBadge
