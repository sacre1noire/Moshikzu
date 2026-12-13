from dataclasses import dataclass
from datetime import datetime
from hashlib import sha256

from pglast.parser import ParseError, scan
from psycopg import errors, sql
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.connection import Connection
from app.models.query_stats import QueryMonitor, QuerySample, QueryWindow
from app.services.query_anomalies import assess_window
from app.services.target_database import TargetDatabaseError, open_target

NORMALIZER_VERSION = "postgres-scan-v1"
LITERALS = {"ICONST", "FCONST", "SCONST", "USCONST", "BCONST", "XCONST", "PARAM", "TRUE_P", "FALSE_P"}


def normalize_query(query: str) -> str | None:
    try:
        tokens = [token for token in scan(query) if token.name not in {"SQL_COMMENT", "C_COMMENT"}]
    except ParseError:
        return None
    if not tokens or tokens[0].name not in {"SELECT", "INSERT", "UPDATE", "DELETE_P", "MERGE", "WITH"}:
        return None
    parts = []
    for token in tokens:
        value = query[token.start:token.end + 1]
        if token.name in LITERALS:
            parts.append("?")
        elif value != ";":
            parts.append(value if value.startswith('"') else value.lower())
    return " ".join(parts)


@dataclass
class Reading:
    sampled_at: datetime
    epoch: str
    counters: dict
    queries: dict[str, str]


def read_counters(connection: Connection) -> Reading:
    with open_target(connection) as target:
        extension = target.execute("""
            SELECT n.nspname, pg_has_role(current_user, 'pg_read_all_stats', 'USAGE'),
                   current_setting('pg_stat_statements.track', true)
            FROM pg_extension e JOIN pg_namespace n ON e.extnamespace = n.oid
            WHERE e.extname = 'pg_stat_statements'
        """).fetchone()
        if not extension:
            raise TargetDatabaseError("В целевой базе отсутствует расширение pg_stat_statements.")
        schema, can_read, tracking = extension
        if not can_read:
            raise TargetDatabaseError("Для статистики других ролей требуется pg_read_all_stats.")
        if tracking in (None, "none"):
            raise TargetDatabaseError("Включите pg_stat_statements в shared_preload_libraries и сбор статистики.")
        namespace = sql.Identifier(schema)
        try:
            metadata = sql.SQL("""
                SELECT statement_timestamp(), pg_postmaster_start_time(), stats_reset, dealloc,
                       (SELECT oid FROM pg_database WHERE datname = current_database())
                FROM {}.pg_stat_statements_info
            """).format(namespace)
            sampled_at, startup, reset, dealloc, dbid = target.execute(metadata).fetchone()
            # Выделенная роль мониторинга выполняет собственные запросы к каталогу.
            statements = sql.SQL("""
                SELECT s.userid, s.queryid, s.query, s.calls, s.total_exec_time,
                       (to_jsonb(s)->>'stats_since')::timestamptz
                FROM {}.pg_stat_statements s
                WHERE s.dbid = %s AND s.toplevel AND s.queryid IS NOT NULL AND s.query IS NOT NULL
                  AND s.userid <> current_user::regrole::oid
            """).format(namespace)
            rows = target.execute(statements, (dbid,)).fetchall()
            end_reset, end_dealloc = target.execute(
                sql.SQL("SELECT stats_reset, dealloc FROM {}.pg_stat_statements_info").format(namespace)
            ).fetchone()
        except (errors.UndefinedTable, errors.UndefinedColumn, errors.ObjectNotInPrerequisiteState):
            raise TargetDatabaseError("Проверьте загрузку и версию расширения pg_stat_statements.") from None
        if (reset, dealloc) != (end_reset, end_dealloc):
            raise TargetDatabaseError("Статистика изменилась во время сбора. Ожидается новый отсчёт.")

    epoch = f"{dbid}:{startup.timestamp()}:{reset}:{dealloc}"
    counters = {}
    queries = {}
    for user_id, query_id, query, calls, elapsed, since in rows:
        key = f"{dbid}:{user_id}:{query_id}"
        counters[key] = [calls, elapsed, since.timestamp() if since else None]
        queries[key] = query
    return Reading(sampled_at, epoch, counters, queries)


def record_reading(db: Session, monitor: QueryMonitor, reading: Reading) -> None:
    previous = monitor.sampled_at
    if previous is not None and reading.sampled_at > previous and monitor.epoch == reading.epoch:
        window = QueryWindow(
            connection_id=monitor.connection_id,
            stream_id=monitor.stream_id,
            started_at=previous,
            ended_at=reading.sampled_at,
            normalizer_version=NORMALIZER_VERSION,
            skipped=0,
        )
        db.add(window)
        db.flush()
        samples = []
        for key, (calls, elapsed, since) in reading.counters.items():
            baseline = monitor.counters.get(key)
            if baseline is not None:
                old_calls, old_elapsed, old_since = baseline
                if old_since != since or calls < old_calls or elapsed < old_elapsed:
                    window.skipped += 1
                    continue
                calls -= old_calls
                elapsed -= old_elapsed
            elif since is None or since < previous.timestamp():
                # Без подтверждённого времени появления первый отсчёт служит базой.
                window.skipped += 1
                continue
            if calls == 0:
                continue
            template = normalize_query(reading.queries[key])
            if not template:
                window.skipped += 1
                continue
            samples.append(QuerySample(
                window_id=window.id,
                statement_key=key,
                template_hash=sha256(template.encode()).hexdigest(),
                query=template,
                calls=calls,
                total_exec_ms=elapsed,
            ))
        assess_window(db, window, samples)
        if settings.ml_enabled:
            window.ml_status = "pending" if samples else "done"
        db.add_all(samples)

    monitor.error_message = None
    monitor.epoch = reading.epoch
    monitor.sampled_at = reading.sampled_at
    monitor.counters = reading.counters
