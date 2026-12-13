import { Badge, Code, Stack, Table, Text, Title } from '@mantine/core'
import type { MetricAssessment, MLAnalysis, QuerySample, StatisticalAnalysis } from '../../entities/query-log/model'

const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 })
const reasons = { frequency_spike: 'Рост частоты вызовов', latency_spike: 'Рост времени выполнения' }

export function AnalysisBadge({ analysis }: { analysis: StatisticalAnalysis | MLAnalysis | null }) {
    if (!analysis) return <Text size="sm" c="dimmed">Нет оценки</Text>
    if (analysis.status === 'cold_start' || analysis.score === null) return <Badge color="gray" variant="light">Мало данных</Badge>
    return (
        <Stack gap={2} align="flex-start">
            <Badge color={analysis.is_anomaly ? 'red' : 'teal'} variant="light">
                {analysis.is_anomaly ? 'Аномалия' : 'Норма'} · {format.format(analysis.score)}
            </Badge>
            {'reasons' in analysis && analysis.reasons.map((key) => (
                <Text key={key} size="xs">{reasons[key]}</Text>
            ))}
            {'reason' in analysis && analysis.reason === 'novel_sql_template' && <Text size="xs">Нетипичный SQL</Text>}
        </Stack>
    )
}

function MetricRow({ label, metric }: { label: string; metric: MetricAssessment }) {
    return (
        <Table.Tr>
            <Table.Td>{label}</Table.Td>
            <Table.Td>{format.format(metric.value)}</Table.Td>
            <Table.Td>{format.format(metric.median)}</Table.Td>
            <Table.Td>{format.format(metric.mad)}</Table.Td>
            <Table.Td>{format.format(metric.threshold)}</Table.Td>
        </Table.Tr>
    )
}

export default function AnalysisDetails({ sample }: { sample: QuerySample }) {
    const stats = sample.statistical_analysis
    const ml = sample.ml_analysis
    return (
        <Stack>
            <Code block style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{sample.query}</Code>
            <Stack gap="xs">
                <Title order={4}>Частота и время выполнения</Title>
                <AnalysisBadge analysis={stats} />
                {stats && (
                    <Text size="sm" c="dimmed">
                        {stats.version} · Наблюдений в истории — {stats.history_size}
                        {stats.status === 'cold_start' && ` из необходимых ${stats.required_history}`}
                    </Text>
                )}
                {stats?.calls_per_minute && stats.mean_exec_ms && (
                    <>
                        <Table.ScrollContainer minWidth={520}>
                            <Table>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>Метрика</Table.Th>
                                        <Table.Th>Сейчас</Table.Th>
                                        <Table.Th>Медиана</Table.Th>
                                        <Table.Th>MAD</Table.Th>
                                        <Table.Th>Порог</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    <MetricRow label="Вызовов в минуту" metric={stats.calls_per_minute} />
                                    <MetricRow label="Среднее время, мс" metric={stats.mean_exec_ms} />
                                </Table.Tbody>
                            </Table>
                        </Table.ScrollContainer>
                        <Text size="sm">Оценка от 1 означает, что хотя бы одна метрика достигла порога.</Text>
                    </>
                )}
            </Stack>
            <Stack gap="xs">
                <Title order={4}>Новизна SQL</Title>
                <AnalysisBadge analysis={ml} />
                {ml && (
                    <>
                        <Text size="sm" c="dimmed">
                            {ml.model} · {ml.model_digest.slice(0, 12)} · {ml.version}
                        </Text>
                        <Text size="sm">
                            Эталонных шаблонов — {ml.reference_size}
                            {ml.status === 'cold_start' && ` из необходимых ${ml.required_references}`}
                        </Text>
                        {ml.similarity !== null && (
                            <>
                                <Text size="sm">
                                    Сходство с ближайшим шаблоном — {format.format(ml.similarity)}.
                                    Порог новизны — {format.format(ml.threshold)}.
                                    Чем выше оценка новизны, тем сильнее запрос отличается от известных шаблонов.
                                </Text>
                                <Text size="xs" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                                    Хеш ближайшего шаблона · {ml.nearest_template_hash}
                                </Text>
                            </>
                        )}
                    </>
                )}
            </Stack>
        </Stack>
    )
}
