import { Anchor, EmptyState, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core'
import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getFindings } from '../../entities/finding/api'
import type { Finding } from '../../entities/finding/model'
import { getRuns } from '../../entities/run/api'
import { getLatestDoneRun, type AnalysisRun } from '../../entities/run/model'
import RunStatusBadge from '../../entities/run/RunStatusBadge'
import RunAnalysis from '../../features/run-analysis/RunAnalysis'
import { formatDate } from '../../shared/lib/formatDate'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import StatCard from '../../shared/ui/StatCard'

interface Overview {
    runs: AnalysisRun[]
    lastDoneRun: AnalysisRun | undefined
    findings: Finding[]
}

async function loadOverview(connectionId: number, signal: AbortSignal): Promise<Overview> {
    const runs = await getRuns(connectionId, signal)
    const lastDoneRun = getLatestDoneRun(runs)
    const findings = lastDoneRun ? await getFindings(lastDoneRun.id, signal) : []
    return { runs, lastDoneRun, findings }
}

function OverviewPage() {
    const connectionId = useNumberParam('connectionId')
    const load = useCallback((signal: AbortSignal) => loadOverview(connectionId, signal), [connectionId])
    const request = useRequest(load)

    return (
        <DataState request={request}>
            {({ runs, lastDoneRun, findings }) => (
                <Stack>
                    <RunAnalysis connectionId={connectionId} runs={runs} reload={request.reload} />
                    {runs.length === 0 ? (
                        <EmptyState
                            title="Анализ ещё не запускался"
                            description="Запустите анализ, чтобы собрать схему и проверить ключи и индексы"
                            py="xl"
                        />
                    ) : (
                        <OverviewResults runs={runs} lastDoneRun={lastDoneRun} findings={findings} />
                    )}
                </Stack>
            )}
        </DataState>
    )
}

function OverviewResults({ runs, lastDoneRun, findings }: Overview) {
    return (
        <Stack>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
                <StatCard value={lastDoneRun?.tables_count ?? '—'} label="Таблиц в схеме" />
                <StatCard value={lastDoneRun ? findings.length : '—'} label="Проблем найдено" />
                <StatCard
                    value={lastDoneRun?.finished_at ? formatDate(lastDoneRun.finished_at) : '—'}
                    label="Последний успешный анализ"
                />
            </SimpleGrid>

            <Title order={4}>История запусков</Title>

            <Table.ScrollContainer minWidth={700}>
                <Table>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>Запуск</Table.Th>
                            <Table.Th>Статус</Table.Th>
                            <Table.Th>Создан</Table.Th>
                            <Table.Th>Взят в работу</Table.Th>
                            <Table.Th>Завершён</Table.Th>
                            <Table.Th>Таблиц</Table.Th>
                        </Table.Tr>
                    </Table.Thead>

                    <Table.Tbody>
                        {runs.map((run) => (
                            <Table.Tr key={run.id}>
                                <Table.Td>
                                    {run.automatic && run.status === 'done' ? (
                                        <Anchor component={Link} to={`schema?run_id=${run.id}`}>
                                            Граф #{run.id}
                                        </Anchor>
                                    ) : `#${run.id}`}
                                    <Text size="xs" c="dimmed">{run.automatic ? 'Автоматический' : 'Ручной'}</Text>
                                </Table.Td>
                                <Table.Td>
                                    <RunStatusBadge status={run.status} />
                                    {run.error_message && (
                                        <Text size="sm" c="red" mt={4}>{run.error_message}</Text>
                                    )}
                                </Table.Td>
                                <Table.Td>{formatDate(run.started_at)}</Table.Td>
                                <Table.Td>{run.claimed_at ? formatDate(run.claimed_at) : '—'}</Table.Td>
                                <Table.Td>{run.finished_at ? formatDate(run.finished_at) : '—'}</Table.Td>
                                <Table.Td>{run.tables_count ?? '—'}</Table.Td>
                            </Table.Tr>
                        ))}
                    </Table.Tbody>
                </Table>
            </Table.ScrollContainer>
        </Stack>
    )
}

export default OverviewPage
