// Типы совпадают со схемами backend (app/schemas/connection.py),
// поэтому имена полей в snake_case — как в JSON, который отдаёт API.

// Подключение, как его отдаёт API (ConnectionRead). Пароля здесь нет: backend его не возвращает.
export interface Connection {
    id: number
    name: string
    host: string
    port: number
    database: string
    username: string
    created_at: string // дата в формате ISO, например '2026-11-14T15:30:00Z'
}

// Данные для создания подключения (ConnectionCreate). Здесь пароль есть.
export interface ConnectionCreate {
    name: string
    host: string
    port: number
    database: string
    username: string
    password: string
}

// Адрес подключения одной строкой: shop_admin@localhost:5432/shop
export function getConnectionAddress(connection: Connection): string {
    return `${connection.username}@${connection.host}:${connection.port}/${connection.database}`
}
