import { Code, EmptyState, Group, Select, SimpleGrid, Stack, Table, TextInput } from '@mantine/core'
import { useCallback, useState } from 'react'
import { getSamples } from '../../entities/query-log/api'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import StatCard from '../../shared/ui/StatCard'

const metrics = [
    { value: 'calls', label: 'Количество вызовов' },
    { value: 'total_exec_ms', label: 'Суммарное время' },
    { value: 'mean_exec_ms', label: 'Среднее время' },
] as const

type Metric = typeof metrics[number]['value']
const milliseconds = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 })

function WindowSamples({ connectionId, windowId }: { connectionId: number; windowId: number }) {
    const load = useCallback(
        (signal: AbortSignal) => getSamples(connectionId, windowId, signal),
        [connectionId, windowId],
    )
    const request = useRequest(load)
    const [search, setSearch] = useState('')
    const [metric, setMetric] = useState<Metric>('calls')

    return (
        <DataState
            request={request}
            emptyTitle="За этот интервал нет записей"
            emptyDescription="Выберите другой интервал или дождитесь новых запросов."
        >
            {(samples) => {
                const calls = samples.reduce((sum, sample) => sum + sample.calls, 0)
                const total = samples.reduce((sum, sample) => sum + sample.total_exec_ms, 0)
                const term = search.trim().toLowerCase()
                const visible = samples
                    .filter((sample) => sample.query.toLowerCase().includes(term))
                    .sort((a, b) => b[metric] - a[metric])

                return (
                    <Stack>
                        <SimpleGrid cols={{ base: 1, sm: 3 }}>
                            <StatCard label="Вызовов" value={calls.toLocaleString('ru-RU')} />
                            <StatCard label="Суммарное время, мс" value={milliseconds.format(total)} />
                            <StatCard label="Среднее за вызов, мс" value={milliseconds.format(total / calls)} />
                        </SimpleGrid>
                        <Group grow>
                            <TextInput
                                label="Поиск по SQL"
                                value={search}
                                onChange={(event) => setSearch(event.currentTarget.value)}
                            />
                            <Select
                                label="По убыванию"
                                data={metrics}
                                value={metric}
                                allowDeselect={false}
                                onChange={(value) => {
                                    const option = metrics.find((item) => item.value === value)
                                    if (option) setMetric(option.value)
                                }}
                            />
                        </Group>
                        {visible.length === 0 ? (
                            <EmptyState title="По этому фильтру запросов нет" py="xl" />
                        ) : (
                            <Table.ScrollContainer minWidth={680}>
                                <Table>
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th w="55%">Шаблон SQL</Table.Th>
                                            <Table.Th>Вызовы</Table.Th>
                                            <Table.Th>Всего, мс</Table.Th>
                                            <Table.Th>Среднее, мс</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {visible.map((sample) => (
                                            <Table.Tr key={sample.id}>
                                                <Table.Td>
                                                    <Code style={{ overflowWrap: 'anywhere' }}>{sample.query}</Code>
                                                </Table.Td>
                                                <Table.Td>{sample.calls.toLocaleString('ru-RU')}</Table.Td>
                                                <Table.Td>{milliseconds.format(sample.total_exec_ms)}</Table.Td>
                                                <Table.Td>{milliseconds.format(sample.mean_exec_ms)}</Table.Td>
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

export default WindowSamples
