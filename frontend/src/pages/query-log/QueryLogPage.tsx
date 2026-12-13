import { Tabs } from '@mantine/core'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import ManualLog from './ManualLog'
import QueryMonitor from './QueryMonitor'

function QueryLogPage() {
    const connectionId = useNumberParam('connectionId')

    return (
        <Tabs key={connectionId} defaultValue="monitor" keepMounted={false}>
            <Tabs.List>
                <Tabs.Tab value="monitor">Статистика SQL</Tabs.Tab>
                <Tabs.Tab value="manual">Ручные записи</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="monitor" pt="md">
                <QueryMonitor connectionId={connectionId} />
            </Tabs.Panel>
            <Tabs.Panel value="manual" pt="md">
                <ManualLog connectionId={connectionId} />
            </Tabs.Panel>
        </Tabs>
    )
}

export default QueryLogPage
