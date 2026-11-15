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

// Вкладка «Граф схемы»: таблицы и связи между ними
function SchemaGraphPage() {
    const connectionId = useNumberParam('connectionId')
    const navigate = useNavigate()
    // Текущая тема Mantine ('light' или 'dark') — чтобы граф тоже стал тёмным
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
                                // Граф только для просмотра: узлы не перетаскиваются и не соединяются вручную
                                nodesDraggable={false}
                                nodesConnectable={false}
                                // node.id — это имя таблицы (см. buildSchemaGraph)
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
