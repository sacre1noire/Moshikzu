import { Group } from '@mantine/core'
import { useCallback } from 'react'
import { Outlet } from 'react-router-dom'
import { getConnection } from '../../entities/connection/api'
import { getConnectionAddress } from '../../entities/connection/model'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import NavButton from '../../shared/ui/NavButton'
import Page from '../../shared/ui/Page'

// Страница одного подключения: заголовок, вкладки и <Outlet/>,
// на место которого роутер подставляет вкладку (обзор, граф, находки, журнал, таблица)
function ConnectionPage() {
    const connectionId = useNumberParam('connectionId')

    // useCallback возвращает ту же самую функцию, пока не изменится connectionId.
    // Без него useRequest видел бы «новый» запрос на каждой отрисовке.
    const loadConnection = useCallback(() => getConnection(connectionId), [connectionId])
    const request = useRequest(loadConnection)

    // Пока подключение грузится, в заголовке общее слово, потом — его имя
    const connection = request.data
    const basePath = `/connections/${connectionId}`

    return (
        <Page
            title={connection?.name ?? 'Подключение'}
            description={connection ? getConnectionAddress(connection) : undefined}
            size="lg"
        >
            <DataState request={request}>
                {() => (
                    <>
                        <Group gap="xs">
                            <NavButton to={basePath}>Обзор</NavButton>
                            <NavButton to={`${basePath}/schema`}>Граф схемы</NavButton>
                            <NavButton to={`${basePath}/findings`}>Находки</NavButton>
                            <NavButton to={`${basePath}/query-log`}>Журнал запросов</NavButton>
                        </Group>

                        <Outlet />
                    </>
                )}
            </DataState>
        </Page>
    )
}

export default ConnectionPage
