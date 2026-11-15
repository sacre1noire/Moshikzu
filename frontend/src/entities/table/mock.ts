import type { TableInfo } from './model'

// Демо-данные: схема каждой подключённой базы. Ключ объекта — id подключения.
// Record<number, TableInfo[]> — объект «число → список таблиц».
export const tablesByConnection: Record<number, TableInfo[]> = {
    // Интернет-магазин
    1: [
        {
            name: 'users',
            columns: [
                { name: 'id', type: 'integer', nullable: false, is_primary_key: true },
                { name: 'email', type: 'varchar', nullable: false, is_primary_key: false },
                { name: 'last_name', type: 'varchar', nullable: true, is_primary_key: false },
                { name: 'created_at', type: 'timestamptz', nullable: false, is_primary_key: false },
            ],
            indexes: ['users_pkey', 'users_email_key', 'idx_users_last_name'],
            foreign_keys: [],
        },
        {
            name: 'orders',
            columns: [
                { name: 'id', type: 'integer', nullable: false, is_primary_key: true },
                { name: 'user_id', type: 'integer', nullable: false, is_primary_key: false },
                { name: 'status', type: 'varchar', nullable: false, is_primary_key: false },
                { name: 'total_amount', type: 'numeric', nullable: false, is_primary_key: false },
                { name: 'created_at', type: 'timestamptz', nullable: false, is_primary_key: false },
            ],
            indexes: ['orders_pkey', 'idx_orders_user_id', 'idx_orders_created_at'],
            foreign_keys: [{ column: 'user_id', references_table: 'users', references_column: 'id' }],
        },
        {
            name: 'sessions',
            columns: [
                { name: 'id', type: 'uuid', nullable: false, is_primary_key: true },
                { name: 'user_id', type: 'integer', nullable: false, is_primary_key: false },
                { name: 'expires_at', type: 'timestamptz', nullable: false, is_primary_key: false },
            ],
            indexes: ['sessions_pkey', 'idx_sessions_user_id'],
            foreign_keys: [{ column: 'user_id', references_table: 'users', references_column: 'id' }],
        },
        {
            name: 'payments',
            columns: [
                { name: 'id', type: 'integer', nullable: false, is_primary_key: true },
                { name: 'order_id', type: 'integer', nullable: false, is_primary_key: false },
                { name: 'amount', type: 'double precision', nullable: false, is_primary_key: false },
                { name: 'paid_at', type: 'timestamptz', nullable: true, is_primary_key: false },
            ],
            indexes: ['payments_pkey'],
            foreign_keys: [{ column: 'order_id', references_table: 'orders', references_column: 'id' }],
        },
    ],

    // Блог
    2: [
        {
            name: 'authors',
            columns: [
                { name: 'id', type: 'integer', nullable: false, is_primary_key: true },
                { name: 'name', type: 'varchar', nullable: false, is_primary_key: false },
                { name: 'email', type: 'varchar', nullable: false, is_primary_key: false },
            ],
            indexes: ['authors_pkey'],
            foreign_keys: [],
        },
        {
            name: 'posts',
            columns: [
                { name: 'id', type: 'integer', nullable: false, is_primary_key: true },
                { name: 'author_id', type: 'integer', nullable: false, is_primary_key: false },
                { name: 'title', type: 'varchar', nullable: false, is_primary_key: false },
                { name: 'body', type: 'text', nullable: false, is_primary_key: false },
                { name: 'created_at', type: 'timestamptz', nullable: false, is_primary_key: false },
            ],
            indexes: ['posts_pkey', 'idx_posts_author_id', 'idx_posts_title'],
            foreign_keys: [{ column: 'author_id', references_table: 'authors', references_column: 'id' }],
        },
        {
            name: 'comments',
            columns: [
                { name: 'id', type: 'integer', nullable: false, is_primary_key: true },
                { name: 'post_id', type: 'integer', nullable: false, is_primary_key: false },
                { name: 'author_name', type: 'varchar', nullable: false, is_primary_key: false },
                { name: 'text', type: 'text', nullable: false, is_primary_key: false },
                { name: 'created_at', type: 'timestamptz', nullable: false, is_primary_key: false },
            ],
            indexes: ['comments_pkey'],
            foreign_keys: [{ column: 'post_id', references_table: 'posts', references_column: 'id' }],
        },
    ],
}
