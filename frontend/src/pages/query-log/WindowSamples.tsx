import { Button, Code, EmptyState, Modal, Select, SimpleGrid, Stack, Table, Text, TextInput } from '@mantine/core'
import { useCallback, useState } from 'react'
import { getSamples } from '../../entities/query-log/api'
import type { QuerySample } from '../../entities/query-log/model'
import AnalysisDetails, { AnalysisBadge } from './AnalysisDetails'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import StatCard from '../../shared/ui/StatCard'

const metrics = [
    { value: 'calls', label: 'Количество вызовов' },
    { value: 'total_exec_ms', label: 'Суммарное время' },
    { value: 'mean_exec_ms', label: 'Среднее время' },
    { value: 'ml', label: 'Новизна SQL' },
    { value: 'stats', label: 'Статистическая оценка' },
] as const

const filters = [
    { value: 'all', label: 'Все запросы' },
    { value: 'any', label: 'Все аномалии' },
    { value: 'ml', label: 'Нетипичный SQL' },
    { value: 'frequency', label: 'Рост частоты' },
    { value: 'latency', label: 'Рост времени выполнения' },
    { value: 'cold', label: 'Мало данных' },
]

function matches(sample: QuerySample, filter: string) {
    const stats = sample.statistical_analysis
    const ml = sample.ml_analysis
    switch (filter) {
        case 'any': return ml?.is_anomaly || stats?.is_anomaly
        case 'ml': return ml?.is_anomaly
        case 'frequency': return stats?.reasons.includes('frequency_spike')
        case 'latency': return stats?.reasons.includes('latency_spike')
        case 'cold': return ml?.status === 'cold_start' || stats?.status === 'cold_start'
        default: return true
    }
}

function metricValue(sample: QuerySample, metric: Metric): number {
    if (metric === 'ml') return sample.ml_analysis?.score ?? -1
    if (metric === 'stats') return sample.statistical_analysis?.score ?? -1
    return sample[metric]
}

type Metric = typeof metrics[number]['value']
const milliseconds = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 })

interface Props {
    connectionId: number
    windowId: number
    mlDone: boolean
}

function WindowSamples({ connectionId, windowId, mlDone }: Props) {
    const load = useCallback(
        (signal: AbortSignal) => getSamples(connectionId, windowId, signal),
        [connectionId, windowId],
    )
    const request = useRequest(load, mlDone ? 1 : 0)
    const [filter, setFilter] = useState('all')
    const [detailId, setDetailId] = useState<number | null>(null)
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
                const anomalies = samples.filter((sample) => matches(sample, 'any')).length
                const assessed = samples.filter((sample) =>
                    sample.ml_analysis?.status === 'scored' || sample.statistical_analysis?.status === 'scored'
                ).length
                const detail = samples.find((sample) => sample.id === detailId)
                const term = search.trim().toLowerCase()
                const visible = samples
                    .filter((sample) => matches(sample, filter) && sample.query.toLowerCase().includes(term))
                    .sort((a, b) => metricValue(b, metric) - metricValue(a, metric))

                return (
                    <Stack>
                        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
                            <StatCard label="Вызовов" value={calls.toLocaleString('ru-RU')} />
                            <StatCard label="Суммарное время, мс" value={milliseconds.format(total)} />
                            <StatCard label="Среднее за вызов, мс" value={milliseconds.format(total / calls)} />
                            <StatCard label="Аномалий / оценённых записей" value={assessed ? `${anomalies} / ${assessed}` : 'Нет оценок'} />
                        </SimpleGrid>
                        <SimpleGrid cols={{ base: 1, sm: 3 }}>
                            <TextInput
                                label="Поиск по SQL"
                                value={search}
                                onChange={(event) => setSearch(event.currentTarget.value)}
                            />
                            <Select
                                label="Результат анализа"
                                data={filters}
                                value={filter}
                                allowDeselect={false}
                                onChange={(value) => setFilter(value ?? 'all')}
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
                        </SimpleGrid>
                        <Text size="sm" c="dimmed">Показано {visible.length} из {samples.length} записей интервала</Text>
                        <Modal opened={!!detail} onClose={() => setDetailId(null)} title="Анализ SQL" size="lg">
                            {detail && <AnalysisDetails sample={detail} />}
                        </Modal>
                        {visible.length === 0 ? (
                            <EmptyState title="По этому фильтру запросов нет" py="xl" />
                        ) : (
                            <Table.ScrollContainer minWidth={940}>
                                <Table>
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th w="35%">Шаблон SQL</Table.Th>
                                            <Table.Th>Статистика</Table.Th>
                                            <Table.Th>Новизна SQL · ML</Table.Th>
                                            <Table.Th>Вызовы</Table.Th>
                                            <Table.Th>Всего, мс</Table.Th>
                                            <Table.Th>Среднее, мс</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {visible.map((sample) => (
                                            <Table.Tr key={sample.id}>
                                                <Table.Td>
                                                    <Stack gap="xs" align="flex-start">
                                                        <Code style={{ overflowWrap: 'anywhere' }}>{sample.query}</Code>
                                                        <Button size="compact-xs" variant="subtle" onClick={() => setDetailId(sample.id)}>
                                                            Подробнее
                                                        </Button>
                                                    </Stack>
                                                </Table.Td>
                                                <Table.Td><AnalysisBadge analysis={sample.statistical_analysis} /></Table.Td>
                                                <Table.Td><AnalysisBadge analysis={sample.ml_analysis} /></Table.Td>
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
