import { fakeRequest } from '../../shared/api/fakeRequest'
import { tablesByConnection } from './mock'
import type { TableInfo } from './model'

export function getTables(connectionId: number): Promise<TableInfo[]> {
    return fakeRequest(() => tablesByConnection[connectionId] ?? [])
}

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
