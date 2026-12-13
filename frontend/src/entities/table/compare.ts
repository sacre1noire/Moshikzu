import type { TableInfo } from './model'

export interface TableChange {
    kind: string
    name: string
    before?: string
    after?: string
}

function columnList(columns: string[]): string {
    return columns.map((column) => `"${column.replaceAll('"', '""')}"`).join(', ')
}

function describeObjects(table: TableInfo, other: TableInfo): Record<string, Map<string, string>> {
    const columns = new Map<string, string>()
    for (const column of table.columns) {
        columns.set(column.name, `${column.type} ${column.nullable ? 'NULL' : 'NOT NULL'}`)
    }

    const keys = new Map<string, string>()
    if (table.primary_key.length) keys.set('PRIMARY KEY', columnList(table.primary_key))

    const unique = new Map<string, string>()
    for (const [name, fields] of Object.entries(table.unique_constraints)) {
        unique.set(name, columnList(fields))
    }

    const indexes = new Map<string, string>()
    for (const index of table.indexes) {
        indexes.set(index.name, index.definition + (index.is_valid ? '' : ' (недействителен)'))
    }

    const foreign = new Map<string, string>()
    const previousKeys = new Map(other.foreign_keys.map((key) => [key.name, key]))
    for (const key of table.foreign_keys) {
        // В ранних снимках есть пары столбцов, но нет полного определения ограничения.
        const otherKey = previousKeys.get(key.name)
        if (key.definition && (!otherKey || otherKey.definition)) {
            foreign.set(key.name, key.definition)
        } else {
            const target = `${columnList([key.references_schema])}.${columnList([key.references_table])}`
            foreign.set(key.name, `(${columnList(key.columns)}) → ${target} (${columnList(key.references_columns)})`)
        }
    }

    return { Столбец: columns, Ключ: keys, Уникальность: unique, Индекс: indexes, Связь: foreign }
}

export function compareTables(before: TableInfo, after: TableInfo): TableChange[] {
    const oldObjects = describeObjects(before, after)
    const newObjects = describeObjects(after, before)
    const changes: TableChange[] = []
    for (const [kind, oldValues] of Object.entries(oldObjects)) {
        const newValues = newObjects[kind]
        for (const name of new Set([...oldValues.keys(), ...newValues.keys()])) {
            const previous = oldValues.get(name)
            const current = newValues.get(name)
            if (previous !== current) changes.push({ kind, name, before: previous, after: current })
        }
    }
    return changes
}
