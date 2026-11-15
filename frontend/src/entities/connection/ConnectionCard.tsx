import { Card, Code, Group, Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'
import { formatDate } from '../../shared/lib/formatDate'
import { getConnectionAddress, type Connection } from './model'

interface ConnectionCardProps {
    connection: Connection
    // Кнопки снизу карточки. Сущность не знает, какие действия с ней возможны:
    // их передаёт страница (открыть, удалить и т.д.)
    actions?: ReactNode
}

function ConnectionCard({ connection, actions }: ConnectionCardProps) {
    return (
        <Card withBorder padding="lg">
            <Stack gap="xs">
                <Text fw={600} size="lg">
                    {connection.name}
                </Text>

                <Code>{getConnectionAddress(connection)}</Code>

                <Text size="sm" c="dimmed">
                    Добавлено: {formatDate(connection.created_at)}
                </Text>

                {actions && <Group mt="sm">{actions}</Group>}
            </Stack>
        </Card>
    )
}

export default ConnectionCard
