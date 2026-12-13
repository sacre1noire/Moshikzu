import { Anchor, Card, Code, List, Stack, Table, Text, Title } from '@mantine/core'
import { useCallback } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getTable } from '../../entities/table/api'
import { tableHref } from '../../entities/table/model'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import TableHistory from './TableHistory'

function TableDetailsPage() {
    const connectionId = useNumberParam('connectionId')
    const { tableName = '' } = useParams()
    const [params] = useSearchParams()
    const schema = params.get('schema_name') ?? 'public'
    const name = params.get('name') ?? tableName
    const runId = params.get('run_id')

    const load = useCallback(
        (signal: AbortSignal) => getTable(connectionId, schema, name, runId, signal),
        [connectionId, schema, name, runId],
    )
    const request = useRequest(load)
    const snapshotId = request.data?.run_id ?? runId
    const graphPath = `/connections/${connectionId}/schema`

    return (
        <Stack>
            <Anchor component={Link} to={snapshotId ? `${graphPath}?run_id=${encodeURIComponent(snapshotId)}` : graphPath} size="sm">
                ← К графу схемы
            </Anchor>

            <DataState request={request}>
                {(table) => (
                    <Stack>
                        <Title order={3}>{table.schema_name}.{table.name}</Title>
                        <Text size="sm" c="dimmed">Запуск #{table.run_id}</Text>

                        <Card withBorder>
                            <Title order={4} mb="xs">Изменения строк</Title>
                            {table.activity ? (
                                <>
                                    <Text>
                                        {table.activity.changes_per_minute.toLocaleString('ru-RU', { maximumFractionDigits: 2 })}
                                        {' '}изменений в минуту за интервал {table.activity.interval_seconds.toFixed(1)} с
                                    </Text>
                                    <Text size="sm">
                                        Вставлено {table.activity.inserted} · Обновлено {table.activity.updated}
                                        {' '}· Удалено {table.activity.deleted}
                                    </Text>
                                </>
                            ) : (
                                <Text size="sm" c="dimmed">
                                    {table.activity_available
                                        ? 'Нет сопоставимого замера. Повторите анализ через 10 секунд или позже.'
                                        : 'В этом снимке нет счётчиков изменений таблицы.'}
                                </Text>
                            )}
                        </Card>

                        <Card withBorder>
                            <Table.ScrollContainer minWidth={480}>
                                <Table>
                                    <Table.Thead>
                                        <Table.Tr>
                                            <Table.Th>Столбец</Table.Th>
                                            <Table.Th>Тип</Table.Th>
                                            <Table.Th>Может быть пустым</Table.Th>
                                            <Table.Th>Первичный ключ</Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>

                                    <Table.Tbody>
                                        {table.columns.map((column) => (
                                            <Table.Tr key={column.name}>
                                                <Table.Td>{column.name}</Table.Td>
                                                <Table.Td>{column.type}</Table.Td>
                                                <Table.Td>{column.nullable ? 'Да' : 'Нет'}</Table.Td>
                                                <Table.Td>{column.is_primary_key ? 'Да' : 'Нет'}</Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            </Table.ScrollContainer>
                        </Card>

                        <Card withBorder>
                            <Title order={4} mb="xs">Ключи и ограничения уникальности</Title>
                            <Text size="sm">Первичный ключ: {table.primary_key.join(', ') || 'отсутствует'}</Text>
                            {Object.entries(table.unique_constraints).map(([constraint, columns]) => (
                                <Text key={constraint} size="sm">{constraint} · UNIQUE ({columns.join(', ')})</Text>
                            ))}
                        </Card>

                        <Card withBorder>
                            <Title order={4} mb="xs">Индексы</Title>
                            {table.indexes.length === 0 && <Text c="dimmed">Индексов нет</Text>}
                            {table.indexes.map((index) => (
                                <Stack key={index.name} gap={4} mb="sm">
                                    <Text size="sm">{index.name}{!index.is_valid && ' · недействителен'}</Text>
                                    <Code block>{index.definition}</Code>
                                </Stack>
                            ))}
                        </Card>

                        <Card withBorder>
                            <Title order={4} mb="xs">Внешние ключи</Title>
                            {table.foreign_keys.length === 0 && <Text c="dimmed">Внешних ключей нет</Text>}
                            <List>
                                {table.foreign_keys.map((key) => {
                                    const target = `${key.references_schema}.${key.references_table}`
                                    return (
                                        <List.Item key={key.name}>
                                            {key.name} ({key.columns.join(', ')}) →{' '}
                                            {key.target_available ? (
                                                <Anchor
                                                    component={Link}
                                                    to={tableHref(
                                                        connectionId,
                                                        key.references_schema,
                                                        key.references_table,
                                                        table.run_id,
                                                    )}
                                                >
                                                    {target}
                                                </Anchor>
                                            ) : target}
                                            {' '}({key.references_columns.join(', ')})
                                            {!key.target_available && ' · таблица вне снимка'}
                                        </List.Item>
                                    )
                                })}
                            </List>
                        </Card>
                        <TableHistory connectionId={connectionId} table={table} />
                    </Stack>
                )}
            </DataState>
        </Stack>
    )
}

export default TableDetailsPage
