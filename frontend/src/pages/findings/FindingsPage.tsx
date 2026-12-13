import { Button, EmptyState, Stack, Text } from '@mantine/core'
import { useCallback, useState } from 'react'
import { getFindings } from '../../entities/finding/api'
import FindingCard from '../../entities/finding/FindingCard'
import { sortBySeverity, type Finding } from '../../entities/finding/model'
import { getRuns } from '../../entities/run/api'
import { getLatestDoneRun, type AnalysisRun } from '../../entities/run/model'
import { tableHref } from '../../entities/table/model'
import FindingsFilter from '../../features/filter-findings/FindingsFilter'
import { EMPTY_FILTER, filterFindings, type FindingsFilterValue } from '../../features/filter-findings/model'
import { formatDate } from '../../shared/lib/formatDate'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'

interface LatestFindings {
    run: AnalysisRun
    findings: Finding[]
}

async function loadLatestFindings(connectionId: number, signal: AbortSignal): Promise<LatestFindings | null> {
    const runs = await getRuns(connectionId, signal)
    const run = getLatestDoneRun(runs)
    if (!run) {
        return null
    }
    const findings = await getFindings(run.id, signal)
    return { run, findings }
}

function FindingsPage() {
    const connectionId = useNumberParam('connectionId')
    const load = useCallback((signal: AbortSignal) => loadLatestFindings(connectionId, signal), [connectionId])
    const request = useRequest(load)

    const [filter, setFilter] = useState<FindingsFilterValue>(EMPTY_FILTER)

    return (
        <DataState
            request={request}
            emptyTitle="Нет завершённых запусков анализа"
            emptyDescription="Находки появятся, когда анализ завершится"
        >
            {({ run, findings }) => {
                const visible = sortBySeverity(filterFindings(findings, filter))

                return (
                    <Stack>
                        <Text size="sm" c="dimmed">
                            Результаты запуска #{run.id}
                            {run.finished_at && ` от ${formatDate(run.finished_at)}`}
                        </Text>

                        {findings.length === 0 ? (
                            <EmptyState title="У этого запуска нет находок" py="xl" />
                        ) : (
                            <>
                                <FindingsFilter value={filter} onChange={setFilter} />

                                <Text size="sm" c="dimmed">
                                    Показано {visible.length} из {findings.length}
                                </Text>

                                {visible.length === 0 ? (
                                    <EmptyState
                                        title="Ничего не найдено"
                                        description="Под условия фильтра не подходит ни одна находка"
                                        py="xl"
                                    >
                                        <Button variant="light" onClick={() => setFilter(EMPTY_FILTER)}>
                                            Сбросить фильтр
                                        </Button>
                                    </EmptyState>
                                ) : (
                                    visible.map((finding) => (
                                        <FindingCard
                                            key={finding.id}
                                            finding={finding}
                                            tableHref={tableHref(
                                                connectionId,
                                                finding.schema_name ?? 'public',
                                                finding.table_name,
                                                run.automatic ? run.id : undefined,
                                            )}
                                        />
                                    ))
                                )}
                            </>
                        )}
                    </Stack>
                )
            }}
        </DataState>
    )
}

export default FindingsPage
