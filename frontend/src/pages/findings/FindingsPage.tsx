import { Button, EmptyState, Stack, Text } from '@mantine/core'
import { useCallback, useState } from 'react'
import { getFindings } from '../../entities/finding/api'
import FindingCard from '../../entities/finding/FindingCard'
import { sortBySeverity, type Finding } from '../../entities/finding/model'
import { getRuns } from '../../entities/run/api'
import { getLatestDoneRun, type AnalysisRun } from '../../entities/run/model'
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

// Находки последнего завершённого запуска.
// null — завершённых запусков нет; DataState покажет это как «пусто».
async function loadLatestFindings(connectionId: number): Promise<LatestFindings | null> {
    const runs = await getRuns(connectionId)
    const run = getLatestDoneRun(runs)
    if (!run) {
        return null
    }
    const findings = await getFindings(run.id)
    return { run, findings }
}

// Вкладка «Находки»
function FindingsPage() {
    const connectionId = useNumberParam('connectionId')
    const load = useCallback(() => loadLatestFindings(connectionId), [connectionId])
    const request = useRequest(load)

    // Состояние фильтра хранится здесь, а FindingsFilter только показывает и меняет его
    const [filter, setFilter] = useState<FindingsFilterValue>(EMPTY_FILTER)

    return (
        <DataState
            request={request}
            emptyTitle="Нет завершённых запусков анализа"
            emptyDescription="Находки появятся, когда анализ завершится"
        >
            {({ run, findings }) => {
                // Список на экране не хранится в состоянии, а вычисляется при каждой отрисовке
                // из двух вещей: загруженных находок и текущего фильтра
                const visible = sortBySeverity(filterFindings(findings, filter))

                return (
                    <Stack>
                        <Text size="sm" c="dimmed">
                            Результаты запуска #{run.id}
                            {run.finished_at && ` от ${formatDate(run.finished_at)}`}
                        </Text>

                        {/* Анализ прошёл, но проблем нет — это тоже «пусто», но с другим смыслом */}
                        {findings.length === 0 ? (
                            <EmptyState title="Проблем не найдено" description="Схема выглядит хорошо" py="xl" />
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
                                            tableHref={`/connections/${connectionId}/tables/${finding.table_name}`}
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
