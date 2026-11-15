import { Badge, Code, EmptyState, Stack, Switch, Table } from '@mantine/core'
import { useCallback, useState } from 'react'
import { getQueryLog } from '../../entities/query-log/api'
import { formatDate } from '../../shared/lib/formatDate'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'

// Вкладка «Журнал запросов»
function QueryLogPage() {
    const connectionId = useNumberParam('connectionId')
    const load = useCallback(() => getQueryLog(connectionId), [connectionId])
    const request = useRequest(load)

    // Переключатель «только аномалии». Это одна строка логики и нужна только здесь,
    // поэтому она живёт в странице, а не в отдельной папке features
    const [onlyAnomalies, setOnlyAnomalies] = useState(false)

    return (
        <DataState
            request={request}
            emptyTitle="Журнал пуст"
            emptyDescription="Здесь появятся SQL-запросы, выполненные в этой базе"
        >
            {(entries) => {
                const anomaliesCount = entries.filter((entry) => entry.is_anomaly).length
                const visible = onlyAnomalies ? entries.filter((entry) => entry.is_anomaly) : entries

                return (
                    <Stack>
                        <Switch
                            label={`Только аномалии (${anomaliesCount})`}
                            checked={onlyAnomalies}
                            onChange={(event) => setOnlyAnomalies(event.currentTarget.checked)}
                        />

                        {visible.length === 0 ? (
                            <EmptyState
                                title="Аномалий нет"
                                description="Все запросы в журнале выглядят обычно"
                                py="xl"
                            />
                        ) : (
                            <Table.ScrollContainer minWidth={640}>
                                <Table>
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th>Запрос</Table.Th>
                                            <Table.Th>Время выполнения</Table.Th>
                                            <Table.Th>Статус</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>

                                    <Table.Tbody>
                                        {visible.map((entry) => (
                                            <Table.Tr key={entry.id}>
                                                <Table.Td>
                                                    <Code>{entry.query}</Code>
                                                </Table.Td>

                                                <Table.Td>{formatDate(entry.executed_at)}</Table.Td>

                                                <Table.Td>
                                                    <Badge
                                                        color={entry.is_anomaly ? 'red' : 'gray'}
                                                        variant="light"
                                                    >
                                                        {entry.is_anomaly ? 'Аномалия' : 'Норма'}
                                                    </Badge>
                                                </Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            </Table.ScrollContainer>
                        )}
                    </Stack>
                )
            }}
        </DataState>
    )
}

export default QueryLogPage
