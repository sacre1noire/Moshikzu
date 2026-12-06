import { MarkerType, Position, type Edge, type Node } from '@xyflow/react'
import type { TableInfo } from '../../entities/table/model'

const STEP_X = 280
const STEP_Y = 110

function getLevels(tables: TableInfo[]): Map<string, number> {
    const byName = new Map(tables.map((table) => [table.name, table]))
    const levels = new Map<string, number>()
    const inProgress = new Set<string>()

    function levelOf(name: string): number {
        const known = levels.get(name)
        if (known !== undefined) return known

        const table = byName.get(name)
        if (!table || inProgress.has(name)) return 0

        inProgress.add(name)
        const parentLevels = table.foreign_keys
            .filter((foreignKey) => foreignKey.references_table !== name)
            .map((foreignKey) => levelOf(foreignKey.references_table))
        const level = parentLevels.length === 0 ? 0 : Math.max(...parentLevels) + 1
        inProgress.delete(name)

        levels.set(name, level)
        return level
    }

    tables.forEach((table) => levelOf(table.name))
    return levels
}

export function buildSchemaGraph(tables: TableInfo[]): { nodes: Node[]; edges: Edge[] } {
    const levels = getLevels(tables)
    const rowsUsed = new Map<number, number>()

    const nodes: Node[] = tables.map((table) => {
        const level = levels.get(table.name) ?? 0
        const row = rowsUsed.get(level) ?? 0
        rowsUsed.set(level, row + 1)

        return {
            id: table.name,
            position: { x: level * STEP_X, y: row * STEP_Y },
            data: { label: table.name },
            sourcePosition: Position.Left,
            targetPosition: Position.Right,
            style: { cursor: 'pointer' },
        }
    })

    const edges: Edge[] = tables.flatMap((table) =>
        table.foreign_keys.map((foreignKey) => ({
            id: `${table.name}.${foreignKey.column}`,
            source: table.name,
            target: foreignKey.references_table,
            label: foreignKey.column,
            markerEnd: { type: MarkerType.ArrowClosed },
        })),
    )

    return { nodes, edges }
}
