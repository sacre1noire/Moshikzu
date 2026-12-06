import { fakeRequest } from '../../shared/api/fakeRequest'
import { connections } from './mock'
import type { Connection, ConnectionCreate } from './model'

// Функции повторяют эндпоинты backend. В лабе 5 внутри будет fetch вместо fakeRequest.

// Счётчик растёт и после удаления подключения, чтобы его данные не достались новому.
let nextConnectionId = Math.max(0, ...connections.map((connection) => connection.id)) + 1

// GET /connections — новые сверху, как в backend
export function getConnections(): Promise<Connection[]> {
    return fakeRequest(() => [...connections].sort((a, b) => b.id - a.id))
}

// GET /connections/{id}
export function getConnection(id: number): Promise<Connection> {
    return fakeRequest(() => {
        const connection = connections.find((item) => item.id === id)
        if (!connection) {
            throw new Error('Подключение не найдено')
        }
        return connection
    })
}

// POST /connections
export function createConnection(data: ConnectionCreate): Promise<Connection> {
    return fakeRequest(() => {
        // Пароль в демо-данных не храним: API его всё равно не возвращает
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

// DELETE /connections/{id}
// Запуски, находки и журнал удалённого подключения в демо-данных остаются,
// но до них уже не добраться. В настоящей БД их удалит ON DELETE CASCADE.
export function deleteConnection(id: number): Promise<void> {
    return fakeRequest(() => {
        const index = connections.findIndex((item) => item.id === id)
        if (index === -1) {
            throw new Error('Подключение не найдено')
        }
        connections.splice(index, 1)
    })
}
