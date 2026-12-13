import { Box, EmptyState, Stack, Text, useComputedColorScheme } from '@mantine/core'
import { Background, Controls, MiniMap, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getSchema } from '../../entities/table/api'
import { tableHref } from '../../entities/table/model'
import { formatDate } from '../../shared/lib/formatDate'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import { buildSchemaGraph } from './buildSchemaGraph'

function SchemaGraphPage() {
    const connectionId = useNumberParam('connectionId')
    const navigate = useNavigate()
    const colorScheme = useComputedColorScheme('light')

    const [params] = useSearchParams()
    const runId = params.get('run_id')
    const load = useCallback((signal: AbortSignal) => getSchema(connectionId, runId, signal), [connectionId, runId])
    const request = useRequest(load)

    return (
        <DataState
            request={request}
            emptyTitle="Схема ещё не загружена"
            emptyDescription="Запустите анализ на вкладке «Обзор»"
        >
            {(snapshot) => {
                if (!snapshot.tables.length) {
                    return (
                        <EmptyState
                            title="В снимке нет доступных таблиц"
                            description="Проверьте права USAGE на схему и SELECT на таблицы."
                            py="xl"
                        />
                    )
                }
                const { nodes, edges } = buildSchemaGraph(snapshot.tables)

                return (
                    <Stack>
                        <Text size="sm" c="dimmed">
                            Запуск #{snapshot.run_id} · {formatDate(snapshot.captured_at)} · Таблиц: {nodes.length}
                        </Text>

                        <Box h={600}>
                            <ReactFlow
                                nodes={nodes}
                                edges={edges}
                                colorMode={colorScheme}
                                fitView
                                fitViewOptions={{ padding: 0.3, maxZoom: 2 }}
                                nodesDraggable={false}
                                nodesConnectable={false}
                                onNodeClick={(_event, node) =>
                                    navigate(tableHref(connectionId, node.data.schema, node.data.name, snapshot.run_id))
                                }
                            >
                                <Background />
                                <Controls />
                                <MiniMap />
                            </ReactFlow>
                        </Box>
                    </Stack>
                )
            }}
        </DataState>
    )
}

export default SchemaGraphPage
