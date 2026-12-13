import '@mantine/core/styles.css'
import { MantineProvider } from '@mantine/core'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from '../features/auth/AuthProvider'
import RequireAuth from '../features/auth/RequireAuth'
import AuthPage from '../pages/auth/AuthPage'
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
                <AuthProvider>
                    <Routes>
                        <Route element={<Layout />}>
                            <Route path="login" element={<AuthPage key="login" mode="login" />} />
                            <Route path="register" element={<AuthPage key="register" mode="register" />} />
                            <Route element={<RequireAuth />}>
                                <Route index element={<ConnectionsPage />} />
                                <Route path="connections/new" element={<ConnectionFormPage />} />
                                <Route path="connections/:connectionId/edit" element={<ConnectionFormPage />} />

                                <Route path="connections/:connectionId" element={<ConnectionPage />}>
                                    <Route index element={<OverviewPage />} />
                                    <Route path="schema" element={<SchemaGraphPage />} />
                                    <Route path="findings" element={<FindingsPage />} />
                                    <Route path="query-log" element={<QueryLogPage />} />
                                    <Route path="tables/:tableName?" element={<TableDetailsPage />} />
                                </Route>

                                <Route path="compare" element={<ComparePage />} />

                                <Route path="schema-graph" element={<ConnectionRedirectPage tab="schema" />} />
                                <Route path="findings" element={<ConnectionRedirectPage tab="findings" />} />
                                <Route path="query-log" element={<ConnectionRedirectPage tab="query-log" />} />
                                <Route path="table-details" element={<ConnectionRedirectPage tab="schema" />} />
                                <Route path="connection" element={<Navigate to="/connections/new" replace />} />
                            </Route>
                            <Route path="*" element={<NotFoundPage />} />
                        </Route>
                    </Routes>
                </AuthProvider>
            </BrowserRouter>
        </MantineProvider>
    )
}

export default App
