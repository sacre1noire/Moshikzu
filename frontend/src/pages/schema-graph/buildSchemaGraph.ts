import { MarkerType, Position, type Edge, type Node } from '@xyflow/react'
import type { TableInfo } from '../../entities/table/model'

type TableNode = Node<{ label: string; schema: string; name: string }>

function tableId(schema: string, name: string): string {
    return `${encodeURIComponent(schema)}:${encodeURIComponent(name)}`
}

export function buildSchemaGraph(tables: TableInfo[]): { nodes: TableNode[]; edges: Edge[] } {
    const byId = new Map(tables.map((table) => [tableId(table.schema_name, table.name), table]))
    const levels = new Map<string, number>()
    const inProgress = new Set<string>()

    function levelOf(id: string): number {
        const known = levels.get(id)
        if (known !== undefined) return known
        const table = byId.get(id)
        if (!table || inProgress.has(id)) return 0

        inProgress.add(id)
        let level = 0
        for (const key of table.foreign_keys) {
            const parent = tableId(key.references_schema, key.references_table)
            if (parent !== id && byId.has(parent)) level = Math.max(level, levelOf(parent) + 1)
        }
        inProgress.delete(id)
        levels.set(id, level)
        return level
    }

    const rowsUsed = new Map<number, number>()
    const nodes: TableNode[] = []
    const edges: Edge[] = []
    for (const [id, table] of byId) {
        const level = levelOf(id)
        const row = rowsUsed.get(level) ?? 0
        rowsUsed.set(level, row + 1)
        nodes.push({
            id,
            position: { x: level * 420, y: row * 140 },
            data: { label: `${table.schema_name}.${table.name}`, schema: table.schema_name, name: table.name },
            sourcePosition: Position.Left,
            targetPosition: Position.Right,
            style: { cursor: 'pointer', width: 190, overflowWrap: 'anywhere' },
        })

        // Несколько связей между одной парой таблиц иначе перекрывают друг друга.
        const labels = new Map<string, string[]>()
        for (const key of table.foreign_keys) {
            const target = tableId(key.references_schema, key.references_table)
            if (!byId.has(target)) continue
            const columns = key.columns.join(', ')
            const group = labels.get(target)
            if (group) group.push(columns)
            else labels.set(target, [columns])
        }
        for (const [target, columns] of labels) {
            edges.push({
                id: `${id}>${target}`,
                source: id,
                target,
                label: columns.join(' · '),
                markerEnd: { type: MarkerType.ArrowClosed },
            })
        }
    }
    return { nodes, edges }
}
