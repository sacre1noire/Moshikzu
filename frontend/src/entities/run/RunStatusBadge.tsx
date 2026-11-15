import { Badge } from '@mantine/core'
import { RUN_STATUS_COLORS, RUN_STATUS_LABELS, type RunStatus } from './model'

interface RunStatusBadgeProps {
    status: RunStatus
}

function RunStatusBadge({ status }: RunStatusBadgeProps) {
    return (
        <Badge color={RUN_STATUS_COLORS[status]} variant="light">
            {RUN_STATUS_LABELS[status]}
        </Badge>
    )
}

export default RunStatusBadge
