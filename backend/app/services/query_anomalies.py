"""Односторонняя оценка роста частоты и задержки по прошлым окнам SQL."""

from collections import defaultdict
from dataclasses import dataclass
from datetime import timedelta
from statistics import median

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.query_stats import QuerySample, QueryWindow
from app.schemas.query_stats import MetricAssessment, StatisticalAnalysis

VERSION = "median-mad-v1"
HISTORY_WINDOWS = 30
MIN_HISTORY = 5


@dataclass(frozen=True)
class Observation:
    calls_per_minute: float
    mean_exec_ms: float

    @classmethod
    def from_counters(cls, calls: int, total_exec_ms: float, duration: timedelta) -> "Observation":
        return cls(calls * 60 / duration.total_seconds(), total_exec_ms / calls)


def assess_metric(value: float, history: list[float], min_increase: float) -> MetricAssessment:
    center = median(history)
    mad = median(abs(item - center) for item in history)
    # Минимальный прирост защищает от нулевого MAD и шума на быстрых запросах.
    increase = max(4.5 * 1.4826 * mad, 2 * center, min_increase)
    return MetricAssessment(
        value=value,
        median=center,
        mad=mad,
        threshold=center + increase,
        score=max(0.0, value - center) / increase,
    )


def assess_sample(current: Observation, history: list[Observation]) -> StatisticalAnalysis:
    result = StatisticalAnalysis(
        version=VERSION,
        status="cold_start",
        history_size=len(history),
        required_history=MIN_HISTORY,
        reasons=[],
    )
    if len(history) < MIN_HISTORY:
        return result

    frequency = assess_metric(current.calls_per_minute, [x.calls_per_minute for x in history], 10.0)
    latency = assess_metric(current.mean_exec_ms, [x.mean_exec_ms for x in history], 1.0)
    result.status = "scored"
    result.calls_per_minute = frequency
    result.mean_exec_ms = latency
    result.score = max(frequency.score, latency.score)
    if frequency.score >= 1:
        result.reasons.append("frequency_spike")
    if latency.score >= 1:
        result.reasons.append("latency_spike")
    result.is_anomaly = bool(result.reasons)
    return result


def assess_window(db: Session, window: QueryWindow, samples: list[QuerySample]) -> None:
    if not samples:
        return

    # Лимит применяем к окнам до соединения с запросами. Текущее окно в историю не входит.
    past = (
        select(QueryWindow.id, QueryWindow.started_at, QueryWindow.ended_at)
        .where(
            QueryWindow.connection_id == window.connection_id,
            QueryWindow.stream_id == window.stream_id,
            QueryWindow.normalizer_version == window.normalizer_version,
            QueryWindow.ended_at <= window.started_at,
            QueryWindow.started_at < QueryWindow.ended_at,
        )
        .order_by(QueryWindow.ended_at.desc())
        .limit(HISTORY_WINDOWS)
        .subquery()
    )
    query = (
        select(
            QuerySample.statement_key, QuerySample.template_hash,
            QuerySample.calls, QuerySample.total_exec_ms,
            past.c.started_at, past.c.ended_at,
        )
        .join(past, past.c.id == QuerySample.window_id)
        .where(QuerySample.statistical_analysis["is_anomaly"].as_boolean().is_not(True))
    )
    history: dict[tuple[str, str], list[Observation]] = defaultdict(list)
    keys = {(sample.statement_key, sample.template_hash) for sample in samples}
    for row in db.execute(query.execution_options(yield_per=1000)):
        key = (row.statement_key, row.template_hash)
        if key in keys:
            history[key].append(Observation.from_counters(
                row.calls, row.total_exec_ms, row.ended_at - row.started_at,
            ))

    duration = window.ended_at - window.started_at
    for sample in samples:
        current = Observation.from_counters(sample.calls, sample.total_exec_ms, duration)
        baseline = history[(sample.statement_key, sample.template_hash)]
        sample.statistical_analysis = assess_sample(current, baseline).model_dump()
