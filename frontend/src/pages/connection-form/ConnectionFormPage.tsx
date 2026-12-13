import { Card } from '@mantine/core'
import { useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getConnection } from '../../entities/connection/api'
import type { Connection } from '../../entities/connection/model'
import ConnectionForm from '../../features/connection-form/ConnectionForm'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import Page from '../../shared/ui/Page'

function EditConnection({ id, onSaved }: { id: number; onSaved: (connection: Connection) => void }) {
    const load = useCallback((signal: AbortSignal) => getConnection(id, signal), [id])
    const request = useRequest(load)

    return (
        <DataState request={request}>
            {(connection) => <ConnectionForm key={connection.id} connection={connection} onSaved={onSaved} />}
        </DataState>
    )
}

function ConnectionFormPage() {
    const navigate = useNavigate()
    const { connectionId } = useParams()
    const onSaved = (connection: Connection) => navigate(`/connections/${connection.id}`, { replace: true })

    return (
        <Page
            title={connectionId ? 'Редактирование подключения' : 'Новое подключение'}
            description="Параметры базы PostgreSQL, которую нужно анализировать"
            size="xs"
        >
            <Card withBorder padding="xl">
                {connectionId ? (
                    <EditConnection id={Number(connectionId)} onSaved={onSaved} />
                ) : (
                    <ConnectionForm onSaved={onSaved} />
                )}
            </Card>
        </Page>
    )
}

export default ConnectionFormPage
