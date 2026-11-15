import { Card, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { useCallback } from 'react'
import { getFindings } from '../../entities/finding/api'
import { compareFindings } from '../../entities/finding/compare'
import { sortBySeverity, type Finding } from '../../entities/finding/model'
import SeverityBadge from '../../entities/finding/SeverityBadge'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import StatCard from '../../shared/ui/StatCard'

interface RunsComparisonProps {
    beforeRunId: number
    afterRunId: number
}

interface FindingsSectionProps {
    title: string
    color: string
    findings: Finding[]
    emptyText: string
}

// Один блок результата: заголовок + короткий список находок
function FindingsSection({ title, color, findings, emptyText }: FindingsSectionProps) {
    return (
        <Card withBorder>
            <Title order={4} c={color} mb="sm">
                {title} ({findings.length})
            </Title>

            {findings.length === 0 ? (
                <Text size="sm" c="dimmed">
                    {emptyText}
                </Text>
            ) : (
                <Stack gap="xs">
                    {sortBySeverity(findings).map((finding) => (
                        <Group key={finding.id} gap="sm" wrap="nowrap">
                            <SeverityBadge severity={finding.severity} />
                            <Text size="sm">
                                {finding.title}{' '}
                                <Text span size="sm" c="dimmed">
                                    — {finding.table_name}
                                </Text>
                            </Text>
                        </Group>
                    ))}
                </Stack>
            )}
        </Card>
    )
}

// Загружает находки двух запусков и показывает, что изменилось.
// Рисуется только когда оба запуска выбраны (это проверяет ComparePage)
function RunsComparison({ beforeRunId, afterRunId }: RunsComparisonProps) {
    // Promise.all запускает оба запроса одновременно и ждёт, пока завершатся оба.
    // Так быстрее, чем по очереди: запросы не зависят друг от друга
    const load = useCallback(
        () =>
            Promise.all([getFindings(beforeRunId), getFindings(afterRunId)]).then(([before, after]) =>
                compareFindings(before, after),
            ),
        [beforeRunId, afterRunId],
    )
    const request = useRequest(load)

    return (
        <DataState request={request}>
            {({ fixed, added, unchanged }) => (
                <Stack>
                    <SimpleGrid cols={{ base: 1, sm: 3 }}>
                        <StatCard value={fixed.length} label="Исправлено" />
                        <StatCard value={added.length} label="Новых проблем" />
                        <StatCard value={unchanged.length} label="Осталось без изменений" />
                    </SimpleGrid>

                    <FindingsSection
                        title="Исправлено"
                        color="green"
                        findings={fixed}
                        emptyText="Ни одна проблема не исчезла"
                    />
                    <FindingsSection
                        title="Новые проблемы"
                        color="red"
                        findings={added}
                        emptyText="Новых проблем нет"
                    />
                    <FindingsSection
                        title="Без изменений"
                        color="dimmed"
                        findings={unchanged}
                        emptyText="Общих проблем нет"
                    />
                </Stack>
            )}
        </DataState>
    )
}

export default RunsComparison
