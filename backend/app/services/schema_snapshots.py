import hashlib
import json

from psycopg.rows import dict_row
from sqlalchemy import cast, func, select
from sqlalchemy.dialects.postgresql import JSONB, JSONPATH
from sqlalchemy.orm import Session

from app.models.analysis_run import AnalysisRun
from app.models.connection import Connection
from app.models.schema_snapshot import SchemaSnapshot
from app.schemas.schema_snapshot import ColumnInfo, ForeignKeyInfo, IndexInfo
from app.services.table_activity import CollectedTable, WriteSample
from app.services.target_database import open_target


TABLES = """
    SELECT t.oid, n.nspname AS schema_name, t.relname AS name,
           extract(epoch FROM statement_timestamp())::float8 AS sampled_at,
           extract(epoch FROM pg_postmaster_start_time()) AS started_at,
           d.datid, extract(epoch FROM d.stats_reset) AS reset_at,
           s.n_tup_ins, s.n_tup_upd, s.n_tup_del
    FROM pg_class t
    JOIN pg_namespace n ON n.oid = t.relnamespace
    LEFT JOIN pg_stat_database d ON d.datname = current_database()
    LEFT JOIN pg_stat_user_tables s ON s.relid = t.oid AND t.relkind = 'r'
        AND current_setting('track_counts')::boolean
    WHERE t.relkind IN ('r', 'p')
      AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
      AND has_schema_privilege(n.oid, 'USAGE')
      AND has_table_privilege(t.oid, 'SELECT')
    ORDER BY n.nspname, t.relname
"""

COLUMNS = """
    SELECT attrelid AS table_id, attname AS name,
           format_type(atttypid, atttypmod) AS type, NOT attnotnull AS nullable
    FROM pg_attribute
    WHERE attrelid = ANY(%s::oid[]) AND attnum > 0 AND NOT attisdropped
    ORDER BY attrelid, attnum
"""

CONSTRAINTS = """
    SELECT c.conrelid AS table_id, c.contype::text AS kind, c.conname AS name,
           CASE WHEN c.contype = 'f' THEN pg_get_constraintdef(c.oid) END AS definition,
           ARRAY(
               SELECT a.attname::text FROM unnest(c.conkey) WITH ORDINALITY AS k(num, pos)
               JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.num
               ORDER BY k.pos
           ) AS columns,
           n.nspname AS references_schema, t.relname AS references_table,
           ARRAY(
               SELECT a.attname::text FROM unnest(c.confkey) WITH ORDINALITY AS k(num, pos)
               JOIN pg_attribute a ON a.attrelid = c.confrelid AND a.attnum = k.num
               ORDER BY k.pos
           ) AS references_columns
    FROM pg_constraint c
    LEFT JOIN pg_class t ON t.oid = c.confrelid
    LEFT JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE c.conrelid = ANY(%s::oid[]) AND c.contype IN ('p', 'u', 'f')
    ORDER BY c.conrelid, c.conname
"""

INDEXES = """
    SELECT i.indrelid AS table_id, t.relname AS name, am.amname AS access_method,
           pg_get_indexdef(i.indexrelid) AS definition,
           i.indisunique AS is_unique, i.indpred IS NOT NULL AS is_partial,
           i.indisvalid AS is_valid,
           ARRAY(
               SELECT a.attname::text FROM unnest(i.indkey) WITH ORDINALITY AS k(num, pos)
               LEFT JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.num
               WHERE k.pos <= i.indnkeyatts
               ORDER BY k.pos
           ) AS columns
    FROM pg_index i
    JOIN pg_class t ON t.oid = i.indexrelid
    JOIN pg_am am ON am.oid = t.relam
    WHERE i.indrelid = ANY(%s::oid[])
    ORDER BY i.indrelid, t.relname
"""


def _collect_table(connection: Connection, row: dict) -> CollectedTable:
    table = CollectedTable.model_validate(row)
    if row["n_tup_ins"] is None or row["datid"] is None:
        return table
    identity = (
        connection.host, connection.port, connection.database, row["datid"],
        str(row["started_at"]), str(row["reset_at"]), row["oid"],
    )
    table.write_sample = WriteSample(
        source=hashlib.sha256(json.dumps(identity).encode()).hexdigest(),
        sampled_at=row["sampled_at"],
        inserted=row["n_tup_ins"],
        updated=row["n_tup_upd"],
        deleted=row["n_tup_del"],
    )
    table.activity_available = True
    return table


def collect_tables(connection: Connection) -> list[CollectedTable]:
    with open_target(connection) as target, target.cursor(row_factory=dict_row) as cursor:
        # Все четыре выборки должны описывать одну версию каталога.
        cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
        cursor.execute(TABLES)
        tables = {row["oid"]: _collect_table(connection, row) for row in cursor}
        if not tables:
            return []
        ids = list(tables)

        cursor.execute(CONSTRAINTS, (ids,))
        for row in cursor:
            table = tables[row["table_id"]]
            if row["kind"] == "p":
                table.primary_key = row["columns"]
            elif row["kind"] == "u":
                table.unique_constraints[row["name"]] = row["columns"]
            else:
                table.foreign_keys.append(ForeignKeyInfo.model_validate(row))

        cursor.execute(COLUMNS, (ids,))
        for row in cursor:
            table = tables[row["table_id"]]
            column = ColumnInfo(**row, is_primary_key=row["name"] in table.primary_key)
            table.columns.append(column)

        cursor.execute(INDEXES, (ids,))
        for row in cursor:
            tables[row["table_id"]].indexes.append(IndexInfo.model_validate(row))

    return list(tables.values())


def save_snapshot(db: Session, run: AnalysisRun, tables: list[CollectedTable]) -> None:
    # Завершение запуска и запись результатов фиксирует вызывающая сторона одной транзакцией.
    db.add(SchemaSnapshot(run_id=run.id, tables=[table.model_dump() for table in tables]))
    run.tables_count = len(tables)


def _snapshots(connection_id: int, owner_id: int):
    return (
        select(SchemaSnapshot)
        .join(AnalysisRun, AnalysisRun.id == SchemaSnapshot.run_id)
        .join(Connection, Connection.id == AnalysisRun.connection_id)
        .where(Connection.id == connection_id, Connection.owner_id == owner_id, AnalysisRun.status == "done")
    )


def get_snapshot(db: Session, connection_id: int, owner_id: int, run_id: int | None) -> SchemaSnapshot | None:
    query = _snapshots(connection_id, owner_id)
    if run_id is not None:
        query = query.where(AnalysisRun.id == run_id)
    return db.scalar(query.order_by(SchemaSnapshot.captured_at.desc(), SchemaSnapshot.run_id.desc()).limit(1))


def get_table_history(db: Session, connection_id: int, owner_id: int, schema_name: str, name: str):
    # Сохраняем в истории даже снимки без таблицы. В API передаём только выбранный объект.
    table = func.jsonb_path_query_first(
        SchemaSnapshot.tables,
        cast('$[*] ? (@.schema_name == $schema && @.name == $name)', JSONPATH),
        cast({"schema": schema_name, "name": name}, JSONB),
        type_=JSONB,
    )
    query = (
        _snapshots(connection_id, owner_id)
        .with_only_columns(SchemaSnapshot.run_id, SchemaSnapshot.captured_at, table.label("table"))
        .order_by(SchemaSnapshot.captured_at, SchemaSnapshot.run_id)
    )
    return db.execute(query).mappings().all()
