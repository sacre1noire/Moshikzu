import { fakeRequest } from '../../shared/api/fakeRequest'
import { tablesByConnection } from './mock'
import type { TableInfo } from './model'

// Список таблиц подключённой базы. Если схему ещё не читали — пустой список.
export function getTables(connectionId: number): Promise<TableInfo[]> {
    return fakeRequest(() => tablesByConnection[connectionId] ?? [])
}

// Одна таблица по имени
export function getTable(connectionId: number, tableName: string): Promise<TableInfo> {
    return fakeRequest(() => {
        const tables = tablesByConnection[connectionId] ?? []
        const table = tables.find((item) => item.name === tableName)
        if (!table) {
            throw new Error(`Таблица «${tableName}» не найдена`)
        }
        return table
    })
}
