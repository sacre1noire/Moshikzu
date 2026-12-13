import { Button, SimpleGrid } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { getConnections } from '../../entities/connection/api'
import ConnectionCard from '../../entities/connection/ConnectionCard'
import DeleteConnectionButton from '../../features/delete-connection/DeleteConnectionButton'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import Page from '../../shared/ui/Page'

function ConnectionsPage() {
    const request = useRequest(getConnections)

    return (
        <Page
            title="Подключения"
            description="Базы данных, которые анализирует Moshikzu"
            size="lg"
            actions={
                <Button component={Link} to="/connections/new" leftSection={<IconPlus size={16} />}>
                    Добавить
                </Button>
            }
        >
            <DataState
                request={request}
                emptyTitle="Подключений пока нет"
                emptyDescription="Добавьте первую базу данных, чтобы запустить анализ"
                emptyAction={
                    <Button component={Link} to="/connections/new">
                        Добавить подключение
                    </Button>
                }
            >
                {(connections) => (
                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                        {connections.map((connection) => (
                            <ConnectionCard
                                key={connection.id}
                                connection={connection}
                                actions={
                                    <>
                                        <Button
                                            component={Link}
                                            to={`/connections/${connection.id}`}
                                            variant="light"
                                        >
                                            Открыть
                                        </Button>
                                        <Button component={Link} to={`/connections/${connection.id}/edit`} variant="default">
                                            Изменить
                                        </Button>

                                        <DeleteConnectionButton
                                            connection={connection}
                                            onDeleted={request.reload}
                                        />
                                    </>
                                }
                            />
                        ))}
                    </SimpleGrid>
                )}
            </DataState>
        </Page>
    )
}

export default ConnectionsPage
