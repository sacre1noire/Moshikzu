import { MarkerType, Position, type Edge, type Node } from '@xyflow/react'
import type { TableInfo } from '../../entities/table/model'

const STEP_X = 280 // расстояние между столбцами
const STEP_Y = 110 // расстояние между таблицами в одном столбце

// «Уровень» таблицы = номер столбца на графе.
// Таблица без внешних ключей — уровень 0 (крайний левый столбец).
// Остальные — на 1 правее самой «дальней» таблицы, на которую ссылаются.
// Пример: users (0) ← orders (1) ← payments (2)
function getLevels(tables: TableInfo[]): Map<string, number> {
    const byName = new Map(tables.map((table) => [table.name, table]))
    const levels = new Map<string, number>()
    const inProgress = new Set<string>() // защита от циклических ссылок (таблица ссылается сама на себя)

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

// Превращает список таблиц в узлы и рёбра для React Flow:
// таблица → узел, внешний ключ → стрелка от таблицы к той, на которую она ссылается
export function buildSchemaGraph(tables: TableInfo[]): { nodes: Node[]; edges: Edge[] } {
    const levels = getLevels(tables)
    const rowsUsed = new Map<number, number>() // сколько таблиц уже стоит в каждом столбце

    const nodes: Node[] = tables.map((table) => {
        const level = levels.get(table.name) ?? 0
        const row = rowsUsed.get(level) ?? 0
        rowsUsed.set(level, row + 1)

        return {
            id: table.name,
            position: { x: level * STEP_X, y: row * STEP_Y },
            data: { label: table.name },
            // Стрелка выходит слева (к таблице левее) и входит справа — линии получаются прямыми
            sourcePosition: Position.Left,
            targetPosition: Position.Right,
            style: { cursor: 'pointer' },
        }
    })

    // flatMap: у каждой таблицы может быть несколько внешних ключей,
    // а нам нужен один общий плоский список рёбер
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
