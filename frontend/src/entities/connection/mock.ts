import type { Connection } from './model'

// Демо-данные вместо таблицы connections. В лабе 5 файл удалим.
export const connections: Connection[] = [
    {
        id: 1,
        name: 'Интернет-магазин',
        host: 'localhost',
        port: 5432,
        database: 'shop',
        username: 'shop_admin',
        created_at: '2026-11-01T09:00:00Z',
    },
    {
        id: 2,
        name: 'Блог',
        host: 'db.example.com',
        port: 5433,
        database: 'blog',
        username: 'blog_reader',
        created_at: '2026-11-10T12:30:00Z',
    },
]
