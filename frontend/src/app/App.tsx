import '@mantine/core/styles.css'
import { MantineProvider } from '@mantine/core'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ConnectionFormPage from '../pages/connection-form/ConnectionFormPage'
import DashboardPage from '../pages/dashboard/DashboardPage'
import FindingsPage from '../pages/findings/FindingsPage'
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
                        <Route index element={<DashboardPage />} />
                        <Route path="connection" element={<ConnectionFormPage />} />
                        <Route path="schema-graph" element={<SchemaGraphPage />} />
                        <Route path="findings" element={<FindingsPage />} />
                        <Route path="table-details" element={<TableDetailsPage />} />
                        <Route path="query-log" element={<QueryLogPage />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </MantineProvider>
    )
}

export default App
