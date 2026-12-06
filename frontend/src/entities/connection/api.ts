import { fakeRequest } from '../../shared/api/fakeRequest'
import { connections } from './mock'
import type { Connection, ConnectionCreate } from './model'

let nextConnectionId = Math.max(0, ...connections.map((connection) => connection.id)) + 1

export function getConnections(): Promise<Connection[]> {
    return fakeRequest(() => [...connections].sort((a, b) => b.id - a.id))
}

export function getConnection(id: number): Promise<Connection> {
    return fakeRequest(() => {
        const connection = connections.find((item) => item.id === id)
        if (!connection) {
            throw new Error('Подключение не найдено')
        }
        return connection
    })
}

export function createConnection(data: ConnectionCreate): Promise<Connection> {
    return fakeRequest(() => {
        const connection: Connection = {
            id: nextConnectionId,
            name: data.name,
            host: data.host,
            port: data.port,
            database: data.database,
            username: data.username,
            created_at: new Date().toISOString(),
        }
        connections.push(connection)
        nextConnectionId += 1
        return connection
    })
}

export function deleteConnection(id: number): Promise<void> {
    return fakeRequest(() => {
        const index = connections.findIndex((item) => item.id === id)
        if (index === -1) {
            throw new Error('Подключение не найдено')
        }
        connections.splice(index, 1)
    })
}
