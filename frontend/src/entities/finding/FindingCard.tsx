import { Card, Group, Text } from '@mantine/core'
import type { Finding } from './model'
import SeverityBadge from './SeverityBadge'

interface FindingCardProps {
    finding: Finding
}

function FindingCard({ finding }: FindingCardProps) {
    return (
        <Card withBorder padding="lg">
            <Group justify="space-between" mb="xs" wrap="nowrap">
                <Text fw={500}>{finding.title}</Text>
                <SeverityBadge severity={finding.severity} />
            </Group>

            <Text size="sm" c="dimmed" mb="xs">
                Таблица: {finding.table_name}
            </Text>

            <Text size="sm">{finding.description}</Text>
        </Card>
    )
}

export default FindingCard
