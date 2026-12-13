"""Периодический сбор статистики для подключений с включённым мониторингом."""

import logging
import time
from datetime import timedelta

from sqlalchemy import func, select

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.connection import Connection
from app.models.query_stats import QueryMonitor
from app.services.query_stats import read_counters, record_reading
from app.services.target_database import TargetDatabaseError

logger = logging.getLogger("moshikzu.collector")


def collect_next() -> bool:
    with SessionLocal.begin() as db:
        job = db.execute(
            select(QueryMonitor, Connection)
            .join(Connection, Connection.id == QueryMonitor.connection_id)
            .where(QueryMonitor.next_poll <= func.now(), Connection.owner_id.is_not(None))
            .order_by(QueryMonitor.next_poll, QueryMonitor.connection_id)
            .limit(1)
            .with_for_update(of=QueryMonitor, skip_locked=True)
        ).first()
        if job is None:
            return False
        monitor, connection = job
        stream = monitor.stream_id
        monitor.next_poll = func.now() + timedelta(seconds=90)
        db.flush()
        lease = monitor.next_poll
        db.expunge(connection)

    try:
        reading = read_counters(connection)
    except TargetDatabaseError as error:
        reading = None
        failure = str(error)

    with SessionLocal.begin() as db:
        monitor = db.scalar(
            select(QueryMonitor)
            .where(
                QueryMonitor.stream_id == stream,
                QueryMonitor.connection_id == connection.id,
                QueryMonitor.next_poll == lease,
            )
            .with_for_update()
        )
        if monitor is None:
            return True
        if reading is None:
            monitor.error_message = failure
            monitor.sampled_at = None
            monitor.counters = {}
            monitor.epoch = None
        else:
            record_reading(db, monitor, reading)
        monitor.next_poll = func.now() + timedelta(seconds=settings.query_interval_seconds)
    return True


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    while True:
        try:
            if not collect_next():
                time.sleep(2)
        except Exception as error:
            logger.error("Collection failed (%s)", type(error).__name__)
            time.sleep(5)
