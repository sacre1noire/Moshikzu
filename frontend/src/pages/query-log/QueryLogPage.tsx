import { Badge, Code, Table } from '@mantine/core'
import { useCallback } from 'react'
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

    return (
        <DataState
            request={request}
            emptyTitle="Журнал пуст"
            emptyDescription="Здесь появятся SQL-запросы, выполненные в этой базе"
        >
            {(entries) => (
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
                            {entries.map((entry) => (
                                <Table.Tr key={entry.id}>
                                    <Table.Td>
                                        <Code>{entry.query}</Code>
                                    </Table.Td>

                                    <Table.Td>{formatDate(entry.executed_at)}</Table.Td>

                                    <Table.Td>
                                        <Badge color={entry.is_anomaly ? 'red' : 'gray'} variant="light">
                                            {entry.is_anomaly ? 'Аномалия' : 'Норма'}
                                        </Badge>
                                    </Table.Td>
                                </Table.Tr>
                            ))}
                        </Table.Tbody>
                    </Table>
                </Table.ScrollContainer>
            )}
        </DataState>
    )
}

export default QueryLogPage
