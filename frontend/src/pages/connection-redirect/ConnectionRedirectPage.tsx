import { Button } from '@mantine/core'
import { Link, Navigate } from 'react-router-dom'
import { getConnections } from '../../entities/connection/api'
import { getLastConnectionId } from '../../entities/connection/lastConnection'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import Page from '../../shared/ui/Page'

export type ConnectionTab = 'schema' | 'findings' | 'query-log'

const TAB_TITLES: Record<ConnectionTab, string> = {
    schema: 'Граф схемы',
    findings: 'Находки',
    'query-log': 'Журнал запросов',
}

interface ConnectionRedirectPageProps {
    tab: ConnectionTab
}

function ConnectionRedirectPage({ tab }: ConnectionRedirectPageProps) {
    const request = useRequest(getConnections)

    return (
        <Page title={TAB_TITLES[tab]} size="lg">
            <DataState
                request={request}
                emptyTitle="Подключений пока нет"
                emptyDescription="Сначала добавьте базу данных — здесь появятся её данные"
                emptyAction={
                    <Button component={Link} to="/connections/new">
                        Добавить подключение
                    </Button>
                }
            >
                {(connections) => {
                    const lastId = getLastConnectionId()
                    const connection = connections.find((item) => item.id === lastId) ?? connections[0]

                    return <Navigate to={`/connections/${connection.id}/${tab}`} replace />
                }}
            </DataState>
        </Page>
    )
}

export default ConnectionRedirectPage
