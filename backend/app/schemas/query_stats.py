from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class MonitorStatus(BaseModel):
    enabled: bool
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


class SampleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    statement_key: str
    template_hash: str
    query: str
    calls: int
    total_exec_ms: float
    mean_exec_ms: float
