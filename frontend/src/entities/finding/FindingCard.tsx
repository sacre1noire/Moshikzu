import { Anchor, Card, Group, Text } from '@mantine/core'
import { Link } from 'react-router-dom'
import type { Finding } from './model'
import SeverityBadge from './SeverityBadge'

interface FindingCardProps {
    finding: Finding
    // Куда ведёт имя таблицы. Адрес передаёт страница: сущность не знает устройства маршрутов
    tableHref?: string
}

function FindingCard({ finding, tableHref }: FindingCardProps) {
    return (
        <Card withBorder padding="lg">
            <Group justify="space-between" mb="xs" wrap="nowrap">
                <Text fw={500}>{finding.title}</Text>
                <SeverityBadge severity={finding.severity} />
            </Group>

            <Text size="sm" c="dimmed" mb="xs">
                Таблица:{' '}
                {tableHref ? (
                    <Anchor component={Link} to={tableHref} size="sm">
                        {finding.table_name}
                    </Anchor>
                ) : (
                    finding.table_name
                )}
            </Text>

            <Text size="sm">{finding.description}</Text>
        </Card>
    )
}

export default FindingCard
