import { Button } from '@mantine/core'
import { Link, Navigate } from 'react-router-dom'
import { getConnections } from '../../entities/connection/api'
import { getLastConnectionId } from '../../entities/connection/lastConnection'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import Page from '../../shared/ui/Page'

// Вкладки подключения, на которые можно перейти из верхнего меню
export type ConnectionTab = 'schema' | 'findings' | 'query-log'

const TAB_TITLES: Record<ConnectionTab, string> = {
    schema: 'Граф схемы',
    findings: 'Находки',
    'query-log': 'Журнал запросов',
}

interface ConnectionRedirectPageProps {
    tab: ConnectionTab
}

// Пункты меню и старые адреса из лабы 1 (/schema-graph, /findings, /query-log)
// не знают, какое подключение открыть. Эта страница выбирает его сама —
// последнее открытое, а если его нет (или его удалили) — первое в списке —
// и сразу перенаправляет на нужную вкладку: /findings → /connections/1/findings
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
                    // ?? — если последнего открытого нет в списке, берём первое
                    const connection = connections.find((item) => item.id === lastId) ?? connections[0]

                    // Navigate — переход прямо во время отрисовки.
                    // replace: эта промежуточная страница не остаётся в истории,
                    // и кнопка «Назад» в браузере не вернёт на неё (иначе снова был бы переход вперёд)
                    return <Navigate to={`/connections/${connection.id}/${tab}`} replace />
                }}
            </DataState>
        </Page>
    )
}

export default ConnectionRedirectPage
