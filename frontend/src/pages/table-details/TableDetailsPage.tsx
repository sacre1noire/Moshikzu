import { Anchor, Card, List, Stack, Table, Text, Title } from '@mantine/core'
import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getTable } from '../../entities/table/api'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'

// Карточка таблицы: /connections/:connectionId/tables/:tableName
function TableDetailsPage() {
    const connectionId = useNumberParam('connectionId')
    // Имя таблицы — строка, поэтому берём его через обычный useParams
    const { tableName = '' } = useParams()

    const load = useCallback(() => getTable(connectionId, tableName), [connectionId, tableName])
    const request = useRequest(load)

    return (
        <Stack>
            <Anchor component={Link} to={`/connections/${connectionId}/schema`} size="sm">
                ← К графу схемы
            </Anchor>

            <DataState request={request}>
                {(table) => (
                    <Stack>
                        <Title order={3}>Таблица: {table.name}</Title>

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
                            <Title order={4} mb="xs">
                                Индексы
                            </Title>

                            <List>
                                {table.indexes.map((index) => (
                                    <List.Item key={index}>{index}</List.Item>
                                ))}
                            </List>
                        </Card>

                        <Card withBorder>
                            <Title order={4} mb="xs">
                                Внешние ключи
                            </Title>

                            {table.foreign_keys.length === 0 ? (
                                <Text size="sm" c="dimmed">
                                    Таблица ни на кого не ссылается
                                </Text>
                            ) : (
                                <List>
                                    {table.foreign_keys.map((foreignKey) => (
                                        <List.Item key={foreignKey.column}>
                                            {foreignKey.column} →{' '}
                                            {/* Ссылка на карточку таблицы, на которую указывает ключ */}
                                            <Anchor
                                                component={Link}
                                                to={`/connections/${connectionId}/tables/${foreignKey.references_table}`}
                                            >
                                                {foreignKey.references_table}
                                            </Anchor>
                                            .{foreignKey.references_column}
                                        </List.Item>
                                    ))}
                                </List>
                            )}
                        </Card>
                    </Stack>
                )}
            </DataState>
        </Stack>
    )
}

export default TableDetailsPage
