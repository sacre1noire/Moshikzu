export interface ColumnInfo {
    name: string
    type: string
    nullable: boolean
    is_primary_key: boolean
}

export interface ForeignKeyInfo {
    name: string
    definition: string | null
    columns: string[]
    references_schema: string
    references_table: string
    references_columns: string[]
}

export interface IndexInfo {
    name: string
    access_method: string | null
    definition: string
    columns: (string | null)[]
    is_unique: boolean
    is_partial: boolean
    is_valid: boolean
}

export interface TableActivity {
    interval_seconds: number
    inserted: number
    updated: number
    deleted: number
    changes_per_minute: number
}

export interface TableInfo {
    activity_available?: boolean
    activity?: TableActivity | null
    schema_name: string
    name: string
    columns: ColumnInfo[]
    primary_key: string[]
    unique_constraints: Record<string, string[]>
    indexes: IndexInfo[]
    foreign_keys: ForeignKeyInfo[]
}

export interface SchemaSnapshot {
    run_id: number
    captured_at: string
    tables: TableInfo[]
}

export interface TableVersion {
    run_id: number
    captured_at: string
    table: TableInfo | null
}

export interface TableDetails extends TableInfo {
    run_id: number
    foreign_keys: (ForeignKeyInfo & { target_available: boolean })[]
}

export function tableHref(connectionId: number, schema: string, name: string, runId?: number): string {
    const params = new URLSearchParams({ schema_name: schema, name })
    if (runId !== undefined) params.set('run_id', String(runId))
    return `/connections/${connectionId}/tables?${params}`
}
