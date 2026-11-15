import { EmptyState, Group, Select, Stack } from '@mantine/core'
import { useState } from 'react'
import { getConnections } from '../../entities/connection/api'
import { getRuns } from '../../entities/run/api'
import { formatDate } from '../../shared/lib/formatDate'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import Page from '../../shared/ui/Page'
import RunsComparison from './RunsComparison'

// Вариант в выпадающем списке. Mantine Select работает со строками, поэтому id — строкой
interface RunOption {
    value: string
    label: string
}

// Все завершённые запуски всех подключений.
// Отдельного эндпоинта «все запуски» на backend нет, поэтому:
// 1) получаем подключения; 2) для каждого — его запуски (одновременно, через Promise.all)
async function loadRunOptions(): Promise<RunOption[]> {
    const connections = await getConnections()
    const runsByConnection = await Promise.all(connections.map((connection) => getRuns(connection.id)))

    // flatMap: из «списка списков» запусков делаем один плоский список вариантов
    return connections.flatMap((connection, index) =>
        runsByConnection[index]
            .filter((run) => run.status === 'done')
            .map((run) => ({
                value: String(run.id),
                label: `${connection.name} — запуск #${run.id} от ${formatDate(run.finished_at ?? run.started_at)}`,
            })),
    )
}

// Сценарий 6: сравнение результатов анализа между запусками
// (одного подключения в разное время или разных подключений)
function ComparePage() {
    // loadRunOptions объявлена вне компонента и не меняется — useCallback не нужен
    const request = useRequest(loadRunOptions)

    // Выбранные запуски. null — ещё не выбран
    const [beforeId, setBeforeId] = useState<string | null>(null)
    const [afterId, setAfterId] = useState<string | null>(null)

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

                        {/* Подсказки вместо результата, пока выбор неполный */}
                        {beforeId === null || afterId === null ? (
                            <EmptyState
                                title="Выберите два запуска"
                                description="Слева — более ранний, справа — более поздний"
                                py="xl"
                            />
                        ) : beforeId === afterId ? (
                            <EmptyState
                                title="Выбран один и тот же запуск"
                                description="Для сравнения нужны два разных запуска"
                                py="xl"
                            />
                        ) : (
                            <RunsComparison beforeRunId={Number(beforeId)} afterRunId={Number(afterId)} />
                        )}
                    </Stack>
                )}
            </DataState>
        </Page>
    )
}

export default ComparePage
