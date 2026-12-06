export interface ColumnInfo {
    name: string
    type: string
    nullable: boolean
    is_primary_key: boolean
}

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
