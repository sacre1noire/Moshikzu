from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class MonitorStatus(BaseModel):
    enabled: bool
    ml_enabled: bool
    stream_id: UUID | None = None
    sampled_at: datetime | None = None
    error_message: str | None = None


class WindowRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    stream_id: UUID
    started_at: datetime
    ended_at: datetime
    normalizer_version: str
    skipped: int
    ml_status: Literal["disabled", "pending", "running", "done", "failed"]
    ml_error: str | None


class MetricAssessment(BaseModel):
    value: float
    median: float
    mad: float
    threshold: float
    score: float


class StatisticalAnalysis(BaseModel):
    version: str
    status: Literal["cold_start", "scored"]
    history_size: int
    required_history: int
    calls_per_minute: MetricAssessment | None = None
    mean_exec_ms: MetricAssessment | None = None
    score: float | None = None
    is_anomaly: bool | None = None
    reasons: list[Literal["frequency_spike", "latency_spike"]]


class MLAnalysis(BaseModel):
    version: str
    model: str
    model_digest: str
    status: Literal["cold_start", "scored"]
    reference_size: int
    required_references: int
    threshold: float
    nearest_template_hash: str | None = None
    similarity: float | None = None
    score: float | None = None
    is_anomaly: bool | None = None
    reason: Literal["novel_sql_template"] | None = None


class SampleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    statement_key: str
    template_hash: str
    query: str
    calls: int
    total_exec_ms: float
    mean_exec_ms: float
    statistical_analysis: StatisticalAnalysis | None = None
    ml_analysis: MLAnalysis | None = None
