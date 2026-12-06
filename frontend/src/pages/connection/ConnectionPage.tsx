import { Group, Stack } from '@mantine/core'
import { useCallback, useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { getConnection } from '../../entities/connection/api'
import { rememberLastConnection } from '../../entities/connection/lastConnection'
import { getConnectionAddress } from '../../entities/connection/model'
import DeleteConnectionButton from '../../features/delete-connection/DeleteConnectionButton'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import NavButton from '../../shared/ui/NavButton'
import Page from '../../shared/ui/Page'

function ConnectionPage() {
    const connectionId = useNumberParam('connectionId')
    const navigate = useNavigate()

    const loadConnection = useCallback(() => getConnection(connectionId), [connectionId])
    const request = useRequest(loadConnection)

    const connection = request.data
    const basePath = `/connections/${connectionId}`

    const loadedId = connection?.id
    useEffect(() => {
        if (loadedId !== undefined) {
            rememberLastConnection(loadedId)
        }
    }, [loadedId])

    return (
        <Page
            title={connection?.name ?? 'Подключение'}
            description={connection ? getConnectionAddress(connection) : undefined}
            size="lg"
            actions={
                connection && (
                    <DeleteConnectionButton connection={connection} onDeleted={() => navigate('/')} />
                )
            }
        >
            <DataState request={request}>
                {() => (
                    <Stack>
                        <Group gap="xs">
                            <NavButton to={basePath}>Обзор</NavButton>
                            <NavButton to={`${basePath}/schema`}>Граф схемы</NavButton>
                            <NavButton to={`${basePath}/findings`}>Находки</NavButton>
                            <NavButton to={`${basePath}/query-log`}>Журнал запросов</NavButton>
                        </Group>

                        <Outlet />
                    </Stack>
                )}
            </DataState>
        </Page>
    )
}

export default ConnectionPage
