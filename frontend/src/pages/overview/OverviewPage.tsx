import { SimpleGrid, Stack, Table, Title } from '@mantine/core'
import { useCallback } from 'react'
import { getFindings } from '../../entities/finding/api'
import type { Finding } from '../../entities/finding/model'
import { getRuns } from '../../entities/run/api'
import { getLatestDoneRun, type AnalysisRun } from '../../entities/run/model'
import RunStatusBadge from '../../entities/run/RunStatusBadge'
import { formatDate } from '../../shared/lib/formatDate'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import StatCard from '../../shared/ui/StatCard'

interface Overview {
    runs: AnalysisRun[]
    lastDoneRun: AnalysisRun | undefined
    findings: Finding[] // находки последнего завершённого запуска
}

// Два запроса подряд: сначала запуски, потом находки последнего завершённого.
// async/await позволяет писать их по порядку, как обычный код.
async function loadOverview(connectionId: number): Promise<Overview> {
    const runs = await getRuns(connectionId)
    const lastDoneRun = getLatestDoneRun(runs)
    const findings = lastDoneRun ? await getFindings(lastDoneRun.id) : []
    return { runs, lastDoneRun, findings }
}

// Вкладка «Обзор»: сводка и история запусков анализа
function OverviewPage() {
    const connectionId = useNumberParam('connectionId')
    const load = useCallback(() => loadOverview(connectionId), [connectionId])
    const request = useRequest(load)

    return (
        <DataState
            request={request}
            isEmpty={(overview) => overview.runs.length === 0}
            emptyTitle="Анализ ещё не запускался"
            emptyDescription="Здесь появятся сводка и история запусков"
        >
            {({ runs, lastDoneRun, findings }) => (
                <Stack>
                    <SimpleGrid cols={{ base: 1, sm: 3 }}>
                        <StatCard value={lastDoneRun?.tables_count ?? '—'} label="Таблиц в схеме" />
                        <StatCard value={findings.length} label="Проблем найдено" />
                        <StatCard
                            value={lastDoneRun?.finished_at ? formatDate(lastDoneRun.finished_at) : '—'}
                            label="Последний успешный анализ"
                        />
                    </SimpleGrid>

                    <Title order={4}>История запусков</Title>

                    {/* ScrollContainer: на узком экране таблица прокручивается вбок, а не ломает вёрстку */}
                    <Table.ScrollContainer minWidth={560}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>Запуск</Table.Th>
                                    <Table.Th>Статус</Table.Th>
                                    <Table.Th>Начат</Table.Th>
                                    <Table.Th>Завершён</Table.Th>
                                    <Table.Th>Таблиц</Table.Th>
                                </Table.Tr>
                            </Table.Thead>

                            <Table.Tbody>
                                {runs.map((run) => (
                                    <Table.Tr key={run.id}>
                                        <Table.Td>#{run.id}</Table.Td>
                                        <Table.Td>
                                            <RunStatusBadge status={run.status} />
                                        </Table.Td>
                                        <Table.Td>{formatDate(run.started_at)}</Table.Td>
                                        <Table.Td>{run.finished_at ? formatDate(run.finished_at) : '—'}</Table.Td>
                                        <Table.Td>{run.tables_count ?? '—'}</Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Table.ScrollContainer>
                </Stack>
            )}
        </DataState>
    )
}

export default OverviewPage
