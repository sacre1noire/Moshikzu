import { Badge, Card, Group, Select, Stack, Table, Text, Title } from '@mantine/core'
import { useCallback, useState } from 'react'
import { getTableHistory } from '../../entities/table/api'
import { compareTables } from '../../entities/table/compare'
import type { TableDetails, TableVersion } from '../../entities/table/model'
import { formatDate } from '../../shared/lib/formatDate'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'

function Changes({ before, after }: { before: TableVersion; after: TableVersion }) {
    if (!before.table && !after.table) return <Text>Таблица отсутствует в обоих снимках.</Text>
    if (!before.table) return <Text>Таблица появилась в снимке #{after.run_id}.</Text>
    if (!after.table) {
        return <Text>В снимке #{after.run_id} таблица отсутствует. Возможно, изменились права доступа или имя таблицы.</Text>
    }
    const changes = compareTables(before.table, after.table)
    if (!changes.length) return <Text c="dimmed">Структура таблицы совпадает в обоих снимках.</Text>

    return (
        <Table.ScrollContainer minWidth={620}>
            <Table style={{ tableLayout: 'fixed', overflowWrap: 'anywhere' }}>
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>Объект</Table.Th>
                        <Table.Th>Было · #{before.run_id}</Table.Th>
                        <Table.Th>Стало · #{after.run_id}</Table.Th>
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    {changes.map((change) => (
                        <Table.Tr key={`${change.kind}:${change.name}`}>
                            <Table.Td>
                                <Text size="sm">{change.kind} · {change.name}</Text>
                                {change.before === undefined ? (
                                    <Badge color="green" variant="light">Добавлено</Badge>
                                ) : change.after === undefined ? (
                                    <Badge color="red" variant="light">Удалено</Badge>
                                ) : (
                                    <Badge variant="light">Изменено</Badge>
                                )}
                            </Table.Td>
                            <Table.Td>{change.before ?? '—'}</Table.Td>
                            <Table.Td>{change.after ?? '—'}</Table.Td>
                        </Table.Tr>
                    ))}
                </Table.Tbody>
            </Table>
        </Table.ScrollContainer>
    )
}

function SnapshotPair({ versions, runId }: { versions: TableVersion[]; runId: number }) {
    const current = versions.findIndex((version) => version.run_id === runId)
    const [before, setBefore] = useState(Math.max(0, current - 1))
    const [after, setAfter] = useState(Math.max(1, current))
    const options = versions.map((version, index) => ({
        value: String(index),
        label: `#${version.run_id} · ${formatDate(version.captured_at)}${version.table ? '' : ' · нет таблицы'}`,
    }))

    return (
        <Stack>
            <Group grow>
                <Select
                    label="Было"
                    data={options.slice(0, -1)}
                    value={String(before)}
                    allowDeselect={false}
                    onChange={(value) => {
                        if (value === null) return
                        const index = Number(value)
                        setBefore(index)
                        if (after <= index) setAfter(index + 1)
                    }}
                />
                <Select
                    label="Стало"
                    data={options.slice(before + 1)}
                    value={String(after)}
                    allowDeselect={false}
                    onChange={(value) => {
                        if (value !== null) setAfter(Number(value))
                    }}
                />
            </Group>
            <Changes before={versions[before]} after={versions[after]} />
        </Stack>
    )
}

function TableHistory({ connectionId, table }: { connectionId: number; table: TableDetails }) {
    const { schema_name, name, run_id } = table
    const load = useCallback(
        (signal: AbortSignal) => getTableHistory(connectionId, schema_name, name, signal),
        [connectionId, schema_name, name],
    )
    const request = useRequest(load)

    return (
        <Card withBorder>
            <Title order={4} mb="sm">История изменений</Title>
            <DataState
                request={request}
                isEmpty={(versions) => versions.length < 2}
                emptyTitle="Для сравнения нужны два снимка"
                emptyDescription="Запустите анализ ещё раз на вкладке «Обзор»."
            >
                {(versions) => <SnapshotPair key={run_id} versions={versions} runId={run_id} />}
            </DataState>
        </Card>
    )
}

export default TableHistory
