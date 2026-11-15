// Структура таблиц анализируемой БД. На backend такого эндпоинта пока нет:
// эти данные появятся, когда анализ будет читать схему настоящей базы.
// Имена полей в snake_case, как у остальных сущностей.

export interface ColumnInfo {
    name: string
    type: string
    nullable: boolean
    is_primary_key: boolean
}

// Внешний ключ: column этой таблицы ссылается на references_table.references_column
export interface ForeignKeyInfo {
    column: string
    references_table: string
    references_column: string
}

export interface TableInfo {
    name: string
    columns: ColumnInfo[]
    indexes: string[]
    foreign_keys: ForeignKeyInfo[]
}
