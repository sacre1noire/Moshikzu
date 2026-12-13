"""Обработчик очереди анализа PostgreSQL. Запуск из backend через python -m app.worker."""

import logging
import multiprocessing
import time
from datetime import timedelta

from sqlalchemy import func, select, update
from sqlalchemy.exc import SQLAlchemyError

from app.db.session import SessionLocal
from app.models.analysis_run import AnalysisRun
from app.models.connection import Connection
from app.services.schema_rules import analyze_schema
from app.services.schema_snapshots import collect_tables, get_snapshot, save_snapshot
from app.services.table_activity import analyze_activity
from app.services.target_database import TargetDatabaseError

logger = logging.getLogger("moshikzu.worker")
TIMEOUT_SECONDS = 120
TIMEOUT_MESSAGE = "Анализ прерван или превысил лимит времени. Запустите его повторно."
FAILURE_MESSAGE = "Не удалось завершить анализ. Повторите запуск."


def claim_next() -> int | None:
    with SessionLocal.begin() as db:
        # После аварийного завершения процесса предыдущий запуск мог остаться в running.
        db.execute(
            update(AnalysisRun)
            .where(
                AnalysisRun.automatic,
                AnalysisRun.status == "running",
                AnalysisRun.claimed_at < func.now() - timedelta(seconds=TIMEOUT_SECONDS),
            )
            .values(status="failed", finished_at=func.now(), error_message=TIMEOUT_MESSAGE)
        )
        run = db.scalar(
            select(AnalysisRun)
            .where(AnalysisRun.automatic, AnalysisRun.status == "pending")
            .order_by(AnalysisRun.id)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if run is None:
            return None
        run.status = "running"
        run.claimed_at = func.now()
        return run.id


def mark_failed(run_id: int, message: str) -> None:
    with SessionLocal.begin() as db:
        db.execute(
            update(AnalysisRun)
            .where(AnalysisRun.id == run_id, AnalysisRun.automatic, AnalysisRun.status == "running")
            .values(status="failed", finished_at=func.now(), error_message=message)
        )


def analyze(run_id: int) -> None:
    with SessionLocal() as db:
        connection = db.scalar(
            select(Connection)
            .join(AnalysisRun, AnalysisRun.connection_id == Connection.id)
            .where(AnalysisRun.id == run_id, AnalysisRun.automatic, AnalysisRun.status == "running")
        )
        if connection is None:
            return
        if connection.owner_id is None:
            raise TargetDatabaseError("У подключения больше нет владельца.")
        db.expunge(connection)

    # Внешний запрос выполняется без транзакции в служебной базе.
    tables = collect_tables(connection)
    findings = list(analyze_schema(run_id, tables))

    with SessionLocal.begin() as db:
        current = db.get(Connection, connection.id, with_for_update=True)
        if current is None:
            return
        run = db.get(AnalysisRun, run_id, with_for_update=True)
        if run is None or run.status != "running":
            return
        fields = ("owner_id", "host", "port", "database", "username", "encrypted_password")
        if any(getattr(current, field) != getattr(connection, field) for field in fields):
            raise TargetDatabaseError("Параметры подключения изменились. Запустите анализ повторно.")
        previous = get_snapshot(db, connection.id, connection.owner_id, None)
        if previous is not None:
            findings.extend(analyze_activity(run_id, tables, previous.tables))
        save_snapshot(db, run, tables)
        db.add_all(findings)
        run.status = "done"
        run.finished_at = func.now()


def execute_job(run_id: int) -> None:
    try:
        analyze(run_id)
    except TargetDatabaseError as error:
        mark_failed(run_id, str(error))
    except Exception as error:
        # Текст исключения драйвера может содержать параметры SQL и данные подключения.
        logger.error("Analysis %s failed (%s)", run_id, type(error).__name__)
        mark_failed(run_id, FAILURE_MESSAGE)


def run_worker() -> None:
    # Независимый процесс ограничивает и время сетевого ожидания, и время обработки снимка.
    context = multiprocessing.get_context("spawn")
    while True:
        try:
            run_id = claim_next()
            if run_id is None:
                time.sleep(2)
                continue
            logger.info("Starting analysis %s", run_id)
            process = context.Process(target=execute_job, args=(run_id,))
            process.start()
            process.join(TIMEOUT_SECONDS)
            if process.is_alive():
                process.kill()
                process.join()
                mark_failed(run_id, TIMEOUT_MESSAGE)
            elif process.exitcode != 0:
                mark_failed(run_id, FAILURE_MESSAGE)
            process.close()
        except SQLAlchemyError as error:
            logger.error("Queue unavailable (%s)", type(error).__name__)
            time.sleep(5)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run_worker()
