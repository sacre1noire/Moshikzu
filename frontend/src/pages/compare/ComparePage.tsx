import { EmptyState, Group, Select, Stack } from '@mantine/core'
import { useState } from 'react'
import { getConnections } from '../../entities/connection/api'
import { getRuns } from '../../entities/run/api'
import { formatDate } from '../../shared/lib/formatDate'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import Page from '../../shared/ui/Page'
import RunsComparison from './RunsComparison'

interface RunOption {
    value: string
    label: string
    timestamp: number
}

async function loadRunOptions(signal: AbortSignal): Promise<RunOption[]> {
    const connections = await getConnections(signal)
    const runsByConnection = await Promise.all(connections.map((connection) => getRuns(connection.id, signal)))

    const options = connections.flatMap((connection, index) =>
        runsByConnection[index]
            .filter((run) => run.status === 'done')
            .map((run) => ({
                value: String(run.id),
                timestamp: Date.parse(run.finished_at ?? run.started_at),
                label: `${connection.name} — запуск #${run.id} от ${formatDate(run.finished_at ?? run.started_at)}`,
            })),
    )
    return options.sort((a, b) => b.timestamp - a.timestamp)
}

function ComparePage() {
    const request = useRequest(loadRunOptions)

    const [beforeId, setBeforeId] = useState<string | null>(null)
    const [afterId, setAfterId] = useState<string | null>(null)
    const before = request.data?.find((option) => option.value === beforeId)
    const after = request.data?.find((option) => option.value === afterId)

    return (
        <Page
            title="Сравнение запусков"
            description="Что исправили и что появилось между двумя анализами"
            size="lg"
        >
            <DataState
                request={request}
                isEmpty={(options) => options.length < 2}
                emptyTitle="Сравнивать пока нечего"
                emptyDescription="Нужно хотя бы два завершённых запуска анализа"
            >
                {(options) => (
                    <Stack>
                        <Group grow align="flex-start">
                            <Select
                                label="Было"
                                placeholder="Выберите запуск"
                                data={options}
                                value={beforeId}
                                onChange={setBeforeId}
                            />

                            <Select
                                label="Стало"
                                placeholder="Выберите запуск"
                                data={options}
                                value={afterId}
                                onChange={setAfterId}
                            />
                        </Group>

                        {!before || !after ? (
                            <EmptyState
                                title="Выберите два запуска"
                                description="Слева — более ранний, справа — более поздний"
                                py="xl"
                            />
                        ) : before.value === after.value ? (
                            <EmptyState
                                title="Выбран один и тот же запуск"
                                description="Для сравнения нужны два разных запуска"
                                py="xl"
                            />
                        ) : before.timestamp > after.timestamp ? (
                            <EmptyState
                                title="Запуски выбраны в обратном порядке"
                                description="В поле «Было» выберите более ранний запуск"
                                py="xl"
                            />
                        ) : (
                            <RunsComparison beforeRunId={Number(before.value)} afterRunId={Number(after.value)} />
                        )}
                    </Stack>
                )}
            </DataState>
        </Page>
    )
}

export default ComparePage
