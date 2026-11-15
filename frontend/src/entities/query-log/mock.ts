import type { QueryLogEntry } from './model'

// Демо-данные вместо таблицы query_log_entries. В лабе 5 файл удалим.
export const queryLog: QueryLogEntry[] = [
    // Интернет-магазин
    {
        id: 1,
        connection_id: 1,
        query: 'SELECT * FROM orders CROSS JOIN users',
        is_anomaly: true,
        executed_at: '2026-11-14T15:27:00Z',
    },
    {
        id: 2,
        connection_id: 1,
        query: 'SELECT * FROM orders',
        is_anomaly: true,
        executed_at: '2026-11-14T15:31:00Z',
    },
    {
        id: 3,
        connection_id: 1,
        query: 'SELECT * FROM users WHERE id = 15',
        is_anomaly: false,
        executed_at: '2026-11-14T15:35:00Z',
    },
    {
        id: 4,
        connection_id: 1,
        query: "SELECT id, status FROM orders WHERE status = 'completed'",
        is_anomaly: false,
        executed_at: '2026-11-14T15:39:00Z',
    },
    {
        id: 5,
        connection_id: 1,
        query: 'SELECT * FROM orders WHERE user_id = 42',
        is_anomaly: false,
        executed_at: '2026-11-14T15:42:00Z',
    },

    // Блог
    {
        id: 6,
        connection_id: 2,
        query: 'SELECT id, title FROM posts ORDER BY created_at DESC LIMIT 10',
        is_anomaly: false,
        executed_at: '2026-11-12T17:50:00Z',
    },
    {
        id: 7,
        connection_id: 2,
        query: 'SELECT * FROM comments WHERE post_id = 7',
        is_anomaly: false,
        executed_at: '2026-11-12T17:55:00Z',
    },
    {
        id: 8,
        connection_id: 2,
        query: 'DELETE FROM comments',
        is_anomaly: true,
        executed_at: '2026-11-12T17:58:00Z',
    },
]
