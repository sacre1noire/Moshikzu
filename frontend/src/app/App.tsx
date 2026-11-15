import '@mantine/core/styles.css'
import { MantineProvider } from '@mantine/core'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ComparePage from '../pages/compare/ComparePage'
import ConnectionPage from '../pages/connection/ConnectionPage'
import ConnectionFormPage from '../pages/connection-form/ConnectionFormPage'
import ConnectionRedirectPage from '../pages/connection-redirect/ConnectionRedirectPage'
import ConnectionsPage from '../pages/connections/ConnectionsPage'
import FindingsPage from '../pages/findings/FindingsPage'
import NotFoundPage from '../pages/not-found/NotFoundPage'
import OverviewPage from '../pages/overview/OverviewPage'
import QueryLogPage from '../pages/query-log/QueryLogPage'
import SchemaGraphPage from '../pages/schema-graph/SchemaGraphPage'
import TableDetailsPage from '../pages/table-details/TableDetailsPage'
import Layout from './Layout'
import theme from './theme'

function App() {
    return (
        <MantineProvider theme={theme}>
            <BrowserRouter>
                <Routes>
                    <Route element={<Layout />}>
                        <Route index element={<ConnectionsPage />} />
                        {/* Точный адрес 'new' важнее параметра ':connectionId', поэтому конфликта нет */}
                        <Route path="connections/new" element={<ConnectionFormPage />} />

                        {/* Вложенные маршруты: ConnectionPage рисует заголовок и вкладки,
                            а вкладка подставляется на место его <Outlet/> */}
                        <Route path="connections/:connectionId" element={<ConnectionPage />}>
                            <Route index element={<OverviewPage />} />
                            <Route path="schema" element={<SchemaGraphPage />} />
                            <Route path="findings" element={<FindingsPage />} />
                            <Route path="query-log" element={<QueryLogPage />} />
                            <Route path="tables/:tableName" element={<TableDetailsPage />} />
                        </Route>

                        <Route path="compare" element={<ComparePage />} />

                        {/* Пункты меню и адреса из лабы 1: ведут на вкладку последнего открытого подключения */}
                        <Route path="schema-graph" element={<ConnectionRedirectPage tab="schema" />} />
                        <Route path="findings" element={<ConnectionRedirectPage tab="findings" />} />
                        <Route path="query-log" element={<ConnectionRedirectPage tab="query-log" />} />
                        {/* Карточку таблицы открывают из графа, поэтому старый адрес ведёт на граф */}
                        <Route path="table-details" element={<ConnectionRedirectPage tab="schema" />} />
                        {/* Старый адрес формы. Navigate просто перенаправляет на новый */}
                        <Route path="connection" element={<Navigate to="/connections/new" replace />} />

                        <Route path="*" element={<NotFoundPage />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </MantineProvider>
    )
}

export default App
