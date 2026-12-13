from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert

from app.api.deps import CurrentUser, DbSession, IdPath, get_connection_or_404
from app.core.config import settings
from app.db.base import MAX_INT
from app.models.query_stats import QueryMonitor, QuerySample, QueryWindow
from app.schemas.query_stats import MonitorStatus, SampleRead, WindowRead

router = APIRouter(prefix="/connections/{connection_id}/query-stats", tags=["query statistics"])


@router.get("", response_model=MonitorStatus)
def monitor_status(connection_id: IdPath, user: CurrentUser, db: DbSession):
    get_connection_or_404(db, connection_id, user.id)
    monitor = db.execute(
        select(QueryMonitor.stream_id, QueryMonitor.sampled_at, QueryMonitor.error_message)
        .where(QueryMonitor.connection_id == connection_id)
    ).mappings().first()
    if monitor is None:
        return MonitorStatus(ml_enabled=settings.ml_enabled, enabled=False)
    return MonitorStatus(ml_enabled=settings.ml_enabled, enabled=True, **monitor)


@router.post("", status_code=204)
def enable_monitor(connection_id: IdPath, user: CurrentUser, db: DbSession):
    connection = get_connection_or_404(db, connection_id, user.id)
    db.refresh(connection, with_for_update=True)
    db.execute(insert(QueryMonitor).values(connection_id=connection.id).on_conflict_do_nothing())
    db.commit()


@router.delete("", status_code=204)
def disable_monitor(connection_id: IdPath, user: CurrentUser, db: DbSession):
    get_connection_or_404(db, connection_id, user.id)
    db.execute(delete(QueryMonitor).where(QueryMonitor.connection_id == connection_id))
    db.commit()


@router.get("/windows", response_model=list[WindowRead])
def list_windows(
    connection_id: IdPath, user: CurrentUser, db: DbSession,
    limit: int = Query(100, ge=1, le=500),
    pinned: int | None = Query(None, ge=1, le=MAX_INT),
):
    get_connection_or_404(db, connection_id, user.id)
    windows = list(db.scalars(
        select(QueryWindow).where(QueryWindow.connection_id == connection_id)
        .order_by(QueryWindow.id.desc()).limit(limit)
    ))
    if pinned is not None and all(item.id != pinned for item in windows):
        selected = db.scalar(
            select(QueryWindow).where(QueryWindow.connection_id == connection_id, QueryWindow.id == pinned)
        )
        if selected is not None:
            windows.append(selected)
    return windows


@router.get("/windows/{window_id}", response_model=list[SampleRead])
def list_samples(connection_id: IdPath, window_id: IdPath, user: CurrentUser, db: DbSession):
    get_connection_or_404(db, connection_id, user.id)
    window = db.get(QueryWindow, window_id)
    if window is None or window.connection_id != connection_id:
        raise HTTPException(status_code=404, detail="Observation window not found")
    return db.scalars(
        select(QuerySample).where(QuerySample.window_id == window_id)
        .order_by(QuerySample.calls.desc(), QuerySample.id)
    ).all()


@router.post("/windows/{window_id}/ml", status_code=202, response_model=WindowRead)
def queue_ml(connection_id: IdPath, window_id: IdPath, user: CurrentUser, db: DbSession):
    get_connection_or_404(db, connection_id, user.id)
    window = db.scalar(
        select(QueryWindow)
        .where(QueryWindow.id == window_id, QueryWindow.connection_id == connection_id)
        .with_for_update()
    )
    if window is None:
        raise HTTPException(status_code=404, detail="Observation window not found")
    if not settings.ml_enabled:
        raise HTTPException(status_code=409, detail="ML-анализ отключён.")
    if window.ml_status not in {"disabled", "failed"}:
        raise HTTPException(status_code=409, detail="Окно уже поставлено в очередь или обработано.")
    window.ml_error = None
    window.ml_status = "pending"
    db.commit()
    db.refresh(window)
    return window
