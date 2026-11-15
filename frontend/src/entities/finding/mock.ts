import type { Finding } from './model'

// Демо-данные вместо таблицы findings. В лабе 5 файл удалим.
// Запуски 1 и 3 — два анализа одного подключения: между ними одну проблему исправили
// (индекс на orders.user_id), а одна появилась (тип суммы в payments). Это пригодится для сравнения.
export const findings: Finding[] = [
    // Запуск 1 (Интернет-магазин, 08.11)
    {
        id: 1,
        run_id: 1,
        table_name: 'orders',
        severity: 'high',
        title: 'Нет индекса на внешнем ключе',
        description:
            'Столбец user_id ссылается на users.id, но не проиндексирован. Поиск заказов пользователя и удаление пользователя читают всю таблицу orders.',
    },
    {
        id: 2,
        run_id: 1,
        table_name: 'payments',
        severity: 'high',
        title: 'Нет индекса на внешнем ключе',
        description:
            'Столбец order_id ссылается на orders.id, но не проиндексирован. Поиск платежей заказа читает всю таблицу payments.',
    },
    {
        id: 3,
        run_id: 1,
        table_name: 'sessions',
        severity: 'medium',
        title: 'Таблица слишком часто меняется',
        description:
            'Около 50 000 вставок и удалений в сутки. Таблица разрастается из-за «мёртвых» строк; стоит проверить настройки autovacuum.',
    },
    {
        id: 4,
        run_id: 1,
        table_name: 'users',
        severity: 'low',
        title: 'Неиспользуемый индекс',
        description:
            'Индекс idx_users_last_name ни разу не использовался запросами, но замедляет каждую запись в таблицу.',
    },

    // Запуск 3 (Интернет-магазин, 14.11)
    {
        id: 5,
        run_id: 3,
        table_name: 'payments',
        severity: 'high',
        title: 'Нет индекса на внешнем ключе',
        description:
            'Столбец order_id ссылается на orders.id, но не проиндексирован. Поиск платежей заказа читает всю таблицу payments.',
    },
    {
        id: 6,
        run_id: 3,
        table_name: 'sessions',
        severity: 'medium',
        title: 'Таблица слишком часто меняется',
        description:
            'Около 50 000 вставок и удалений в сутки. Таблица разрастается из-за «мёртвых» строк; стоит проверить настройки autovacuum.',
    },
    {
        id: 7,
        run_id: 3,
        table_name: 'users',
        severity: 'low',
        title: 'Неиспользуемый индекс',
        description:
            'Индекс idx_users_last_name ни разу не использовался запросами, но замедляет каждую запись в таблицу.',
    },
    {
        id: 8,
        run_id: 3,
        table_name: 'payments',
        severity: 'medium',
        title: 'Денежная сумма хранится как float',
        description:
            'Столбец amount имеет тип double precision: при сложении сумм возникают ошибки округления. Для денег лучше numeric.',
    },

    // Запуск 4 (Блог, 12.11)
    {
        id: 9,
        run_id: 4,
        table_name: 'comments',
        severity: 'high',
        title: 'Нет индекса на внешнем ключе',
        description:
            'Столбец post_id ссылается на posts.id, но не проиндексирован. Загрузка комментариев к посту читает всю таблицу comments.',
    },
    {
        id: 10,
        run_id: 4,
        table_name: 'posts',
        severity: 'low',
        title: 'Неиспользуемый индекс',
        description:
            'Индекс idx_posts_title ни разу не использовался запросами, но замедляет каждую запись в таблицу.',
    },
]
