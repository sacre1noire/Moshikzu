"""Очередь ML-анализа SQL. Запуск из backend через python -m app.ml_worker."""

import logging
import time
from datetime import datetime, timedelta
from itertools import batched

import httpx
from sqlalchemy import distinct, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, aliased

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.query_stats import QueryEmbedding, QuerySample, QueryWindow
from app.services.sql_embeddings import BATCH_SIZE, EmbeddingError, embed, get_digest, score_templates

logger = logging.getLogger("moshikzu.ml")
LEASE = timedelta(minutes=10)
HISTORY_WINDOWS = 30
MAX_REFERENCES = 512


def claim_next() -> QueryWindow | None:
    with SessionLocal.begin() as db:
        db.execute(
            update(QueryWindow)
            .where(QueryWindow.ml_status == "running", QueryWindow.ml_claimed_at < func.now() - LEASE)
            .values(ml_status="failed", ml_claimed_at=None, ml_error="Обработка прервана. Повторите анализ.")
        )
        # Даже при нескольких обработчиках окна одной серии обрабатываются по порядку.
        earlier = aliased(QueryWindow)
        blocked = select(earlier.id).where(
            earlier.stream_id == QueryWindow.stream_id,
            earlier.id < QueryWindow.id,
            earlier.ml_status.in_(("pending", "running")),
        ).exists()
        window = db.scalar(
            select(QueryWindow).where(QueryWindow.ml_status == "pending", ~blocked)
            .order_by(QueryWindow.id).limit(1).with_for_update(skip_locked=True)
        )
        if window is None:
            return None
        window.ml_status = "running"
        window.ml_claimed_at = func.now()
        db.flush()
        db.refresh(window)
        db.expunge(window)
        return window


def reference_hashes(db: Session, window: QueryWindow, digest: str) -> list[str]:
    past = (
        select(QueryWindow.id)
        .where(
            QueryWindow.connection_id == window.connection_id,
            QueryWindow.stream_id == window.stream_id,
            QueryWindow.normalizer_version == window.normalizer_version,
            QueryWindow.ended_at <= window.started_at,
        )
        .order_by(QueryWindow.ended_at.desc()).limit(HISTORY_WINDOWS)
    )
    occurrences = func.count(distinct(QuerySample.window_id))
    return list(db.scalars(
        select(QuerySample.template_hash)
        .where(
            QuerySample.window_id.in_(past),
            QuerySample.ml_analysis["model_digest"].as_string() == digest,
            QuerySample.ml_analysis["is_anomaly"].as_boolean().is_not(True),
            QuerySample.statistical_analysis["is_anomaly"].as_boolean().is_not(True),
        )
        .group_by(QuerySample.template_hash)
        .having(occurrences >= 2)
        .order_by(occurrences.desc(), QuerySample.template_hash)
        .limit(MAX_REFERENCES)
    ))


def owned(window: QueryWindow):
    return (
        QueryWindow.id == window.id,
        QueryWindow.ml_status == "running",
        QueryWindow.ml_claimed_at == window.ml_claimed_at,
    )


def cache_batch(window: QueryWindow, scope: dict, vectors: dict[str, bytes]) -> datetime | None:
    with SessionLocal.begin() as db:
        claimed_at = db.scalar(
            update(QueryWindow).where(*owned(window))
            .values(ml_claimed_at=func.now()).returning(QueryWindow.ml_claimed_at)
        )
        if claimed_at is None:
            return None
        db.execute(
            insert(QueryEmbedding).on_conflict_do_nothing(),
            [dict(scope, template_hash=key, vector=value) for key, value in vectors.items()],
        )
        return claimed_at


def analyze(window: QueryWindow) -> None:
    with SessionLocal() as db:
        templates = dict(db.execute(
            select(QuerySample.template_hash, QuerySample.query).where(QuerySample.window_id == window.id)
        ).all())
    results = {}
    if templates:
        results = analyze_templates(window, templates)

    with SessionLocal.begin() as db:
        current = db.scalar(select(QueryWindow).where(*owned(window)).with_for_update())
        if current is None:
            return
        for sample in db.scalars(select(QuerySample).where(QuerySample.window_id == window.id)):
            sample.ml_analysis = results[sample.template_hash].model_dump()
        current.ml_status = "done"
        current.ml_claimed_at = None


def analyze_templates(window: QueryWindow, templates: dict[str, str]):
    model = settings.ollama_model
    # Не передаём SQL через системные HTTP-прокси и не держим транзакцию во время инференса.
    with httpx.Client(base_url=settings.ollama_url, timeout=180, trust_env=False) as client:
        digest = get_digest(client, model)
        scope = dict(
            connection_id=window.connection_id, normalizer_version=window.normalizer_version,
            model_digest=digest,
        )
        with SessionLocal() as db:
            references = reference_hashes(db, window, digest)
            vectors = {}
            for keys in batched(set(templates).union(references), 1000):
                rows = db.execute(
                    select(QueryEmbedding.template_hash, QueryEmbedding.vector)
                    .filter_by(**scope).where(QueryEmbedding.template_hash.in_(keys))
                )
                vectors.update(rows.all())

        for batch in batched(sorted(templates.keys() - vectors.keys()), BATCH_SIZE):
            encoded = embed(client, model, [templates[key] for key in batch])
            if get_digest(client, model) != digest:
                raise EmbeddingError("Версия модели изменилась во время анализа. Повторите запуск.")
            additions = dict(zip(batch, encoded, strict=True))
            claimed_at = cache_batch(window, scope, additions)
            if claimed_at is None:
                raise EmbeddingError("Окно удалено или передано другому обработчику.")
            window.ml_claimed_at = claimed_at
            vectors.update(additions)

    return score_templates(list(templates), references, vectors, model, digest, settings.ml_novelty_threshold)


def process_next() -> bool:
    window = claim_next()
    if window is None:
        return False
    try:
        analyze(window)
    except Exception as error:
        # Ответ модели и ошибки драйвера могут содержать SQL.
        logger.error("ML window %s failed (%s)", window.id, type(error).__name__)
        message = "Ошибка ML-анализа. Проверьте доступность Ollama и повторите запуск."
        if isinstance(error, EmbeddingError):
            message = str(error)
        with SessionLocal.begin() as db:
            db.execute(
                update(QueryWindow).where(*owned(window))
                .values(ml_status="failed", ml_claimed_at=None, ml_error=message)
            )
    return True


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    if not settings.ml_enabled:
        raise SystemExit("Для запуска ML-обработчика задайте ML_ENABLED=true.")
    while True:
        try:
            if not process_next():
                time.sleep(2)
        except Exception as error:
            logger.error("ML queue unavailable (%s)", type(error).__name__)
            time.sleep(5)
