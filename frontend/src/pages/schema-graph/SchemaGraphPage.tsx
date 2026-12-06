import { Box, Stack, Text, useComputedColorScheme } from '@mantine/core'
import { Background, Controls, MiniMap, ReactFlow } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTables } from '../../entities/table/api'
import { useNumberParam } from '../../shared/lib/useNumberParam'
import { useRequest } from '../../shared/lib/useRequest'
import DataState from '../../shared/ui/DataState'
import { buildSchemaGraph } from './buildSchemaGraph'

function SchemaGraphPage() {
    const connectionId = useNumberParam('connectionId')
    const navigate = useNavigate()
    const colorScheme = useComputedColorScheme('light')

    const load = useCallback(() => getTables(connectionId), [connectionId])
    const request = useRequest(load)

    return (
        <DataState
            request={request}
            emptyTitle="Схема ещё не загружена"
            emptyDescription="Таблицы и связи появятся после первого анализа"
        >
            {(tables) => {
                const { nodes, edges } = buildSchemaGraph(tables)

                return (
                    <Stack>
                        <Text size="sm" c="dimmed">
                            Нажмите на таблицу, чтобы открыть её карточку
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
                                    navigate(`/connections/${connectionId}/tables/${node.id}`)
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
